import asyncio
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.models import GenerationOutput, Generation, GenerationSession, ApiKey, DatasetEntry
from app.services.ai_provider import call_model
from app.services.prompt_builder import build_model_system_prompt, build_judge_system_prompt
from app.core.config import settings
from app.core.security import decrypt_api_key


async def get_api_keys(db: AsyncSession) -> dict:
    result = await db.execute(select(ApiKey).where(ApiKey.is_active == True))
    keys = result.scalars().all()
    return {k.provider: decrypt_api_key(k.encrypted_key) for k in keys}


async def get_model_history(db: AsyncSession, session_id: str, model_id: str) -> List[dict]:
    """Get last 5 outputs for a model in a session."""
    result = await db.execute(
        select(GenerationOutput)
        .join(Generation)
        .where(Generation.session_id == session_id, GenerationOutput.model_id == model_id)
        .order_by(desc(Generation.created_at))
        .limit(5)
    )
    outputs = result.scalars().all()
    history = []
    for o in outputs:
        scores = {}
        if o.judge_score_visual is not None:
            scores = {
                "visual": o.judge_score_visual,
                "code": o.judge_score_code,
                "security": o.judge_score_security,
                "logic": o.judge_score_logic,
            }
        history.append({
            "scores": scores,
            "judge_comment": o.judge_weaknesses or "",
        })
    return history


async def get_session_leaderboard(db: AsyncSession, session_id: str) -> List[dict]:
    """Compute current leaderboard for session."""
    result = await db.execute(
        select(GenerationOutput)
        .join(Generation)
        .where(Generation.session_id == session_id, GenerationOutput.judge_average != None)
    )
    outputs = result.scalars().all()

    model_scores = {}
    for o in outputs:
        if o.model_id not in model_scores:
            model_scores[o.model_id] = {"model_name": o.model_name, "scores": []}
        model_scores[o.model_id]["scores"].append(o.judge_average)

    leaderboard = []
    for model_id, data in model_scores.items():
        avg = sum(data["scores"]) / len(data["scores"]) if data["scores"] else 0
        leaderboard.append({"model_id": model_id, "model_name": data["model_name"], "avg": avg})

    return sorted(leaderboard, key=lambda x: x["avg"], reverse=True)


async def run_generation(generation_id: str, db: AsyncSession):
    """Main orchestration: generate with all models, then judge."""
    # Load generation
    result = await db.execute(select(Generation).where(Generation.id == generation_id))
    generation = result.scalar_one_or_none()
    if not generation:
        return

    # Check for early cancellation
    if generation.status == "cancelled":
        return

    # Update status
    generation.status = "generating"
    await db.commit()

    # Load session
    result = await db.execute(select(GenerationSession).where(GenerationSession.id == generation.session_id))
    session = result.scalar_one_or_none()

    # Get API keys
    api_keys = await get_api_keys(db)

    # Get leaderboard
    leaderboard = await get_session_leaderboard(db, generation.session_id)

    # Prepare generation tasks for each model
    active_models = [m for m in settings.MODELS_FIXED if m["provider"] in api_keys]

    # Pre-fetch histories sequentially (safety first with AsyncSession)
    model_configs = []
    for model in active_models:
        history = await get_model_history(db, generation.session_id, model["id"])
        model_configs.append((model, history))

    async def generate_task(model: dict, history: list):
        system_prompt = build_model_system_prompt(
            model_id=model["id"],
            model_name=model["name"],
            domain_id=generation.domain,
            history=history,
            leaderboard=leaderboard,
        )
        api_key = api_keys.get(model["provider"], "")
        return await call_model(
            provider=model["provider"],
            model_id=model["id"],
            system_prompt=system_prompt,
            user_prompt=generation.prompt,
            api_key=api_key,
        )

    # Run all model generations in parallel (Network only)
    results = await asyncio.gather(*[generate_task(m, h) for m, h in model_configs], return_exceptions=True)

    # REFRESH and CHECK cancellation status
    await db.refresh(generation)
    if generation.status == "cancelled":
        return

    # Process results sequentially in the DB
    outputs = []
    for (model, _), result_data in zip(model_configs, results):
        if isinstance(result_data, Exception):
            result_data = {"error": str(result_data)}

        output = GenerationOutput(
            generation_id=generation_id,
            model_id=model["id"],
            model_name=model["name"],
            provider=model["provider"],
        )

        if "error" in result_data and "code" not in result_data:
            output.error = result_data.get("error")
            output.raw_response = result_data.get("raw", "")
        else:
            output.code = result_data.get("code")
            output.language = result_data.get("language")
            output.libs = result_data.get("libs", [])
            output.explanation = result_data.get("explanation")
            ss = result_data.get("self_score", {})
            output.self_score_visual = ss.get("visual")
            output.self_score_code = ss.get("code")
            output.self_score_security = ss.get("security")
            output.self_score_logic = ss.get("logic")

        db.add(output)
        outputs.append(output)

    await db.commit()

    # Update status to evaluating
    generation.status = "evaluating"
    await db.commit()

    # Build judge input
    valid_outputs = [o for o in outputs if o.code and not o.error]
    if not valid_outputs:
        generation.status = "complete"
        await db.commit()
        return

    # CHECK cancellation status again before judge
    await db.refresh(generation)
    if generation.status == "cancelled":
        return

    judge_inputs = [
        {
            "model_id": o.model_id,
            "model_name": o.model_name,
            "code": o.code,
            "explanation": o.explanation,
            "self_score": {
                "visual": o.self_score_visual,
                "code": o.self_score_code,
                "security": o.self_score_security,
                "logic": o.self_score_logic,
            },
        }
        for o in valid_outputs
    ]

    if judge_inputs and session:
        judge_system = build_judge_system_prompt(
            judge_model_id=session.judge_model,
            domain_id=generation.domain,
            original_prompt=generation.prompt,
            outputs=judge_inputs,
        )

        judge_api_key = api_keys.get(session.judge_provider, "")
        judge_result = await call_model(
            provider=session.judge_provider,
            model_id=session.judge_model,
            system_prompt=judge_system,
            user_prompt="Évalue les sorties des modèles selon les critères définis.",
            api_key=judge_api_key,
            max_tokens=4096,
        )

        if "evaluations" in judge_result:
            for eval_item in judge_result["evaluations"]:
                model_id = eval_item.get("model_id")
                matching = next((o for o in outputs if o.model_id == model_id), None)
                if matching:
                    scores = eval_item.get("scores", {})
                    matching.judge_score_visual = scores.get("visual")
                    matching.judge_score_code = scores.get("code")
                    matching.judge_score_security = scores.get("security")
                    matching.judge_score_logic = scores.get("logic")
                    matching.judge_average = eval_item.get("average")
                    matching.judge_comments = eval_item.get("comments")
                    matching.judge_tags = eval_item.get("tags", [])
                    matching.judge_strengths = eval_item.get("strengths")
                    matching.judge_weaknesses = eval_item.get("weaknesses")
                    rec = eval_item.get("recommendation", "review")
                    matching.judge_recommendation = rec
                    if rec == "accept":
                        matching.final_status = "accepted"
                    elif rec == "reject":
                        matching.final_status = "rejected"
                    else:
                        matching.final_status = "pending"

            await db.commit()

            # Auto-add accepted outputs to dataset
            for o in outputs:
                if o.final_status == "accepted" and o.code:
                    entry = DatasetEntry(
                        output_id=o.id,
                        session_id=generation.session_id,
                        domain=generation.domain,
                        instruction=generation.prompt,
                        output=o.code,
                        model_source=o.model_id,
                        scores={
                            "visual": o.judge_score_visual,
                            "code": o.judge_score_code,
                            "security": o.judge_score_security,
                            "logic": o.judge_score_logic,
                            "average": o.judge_average,
                        },
                        tags=o.judge_tags or [],
                    )
                    db.add(entry)
                    o.is_in_dataset = True

            await db.commit()

    # Final check
    await db.refresh(generation)
    if generation.status == "cancelled":
        return

    generation.status = "complete"
    await db.commit()
