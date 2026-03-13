import asyncio
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload
from app.db.database import get_db, AsyncSessionLocal
from app.models import Generation, GenerationOutput, GenerationSession
from app.schemas import GenerationCreate, GenerationResponse, ManualEvaluationUpdate, GenerationOutputResponse
from app.services.generation_service import run_generation

router = APIRouter(prefix="/generations", tags=["generations"])


async def run_generation_background(generation_id: str):
    async with AsyncSessionLocal() as db:
        await run_generation(generation_id, db)


@router.post("", response_model=GenerationResponse)
async def create_generation(
    payload: GenerationCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    # Check session exists
    result = await db.execute(select(GenerationSession).where(GenerationSession.id == payload.session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Get round number
    result = await db.execute(
        select(Generation).where(Generation.session_id == payload.session_id).order_by(desc(Generation.round_number))
    )
    last = result.scalars().first()
    round_number = (last.round_number + 1) if last else 1

    generation = Generation(
        session_id=payload.session_id,
        prompt=payload.prompt,
        domain=session.domain,
        round_number=round_number,
    )
    db.add(generation)
    await db.commit()
    await db.refresh(generation)

    # Run in background
    background_tasks.add_task(run_generation_background, generation.id)

    return GenerationResponse(
        id=generation.id,
        session_id=generation.session_id,
        prompt=generation.prompt,
        domain=generation.domain,
        round_number=generation.round_number,
        status=generation.status,
        outputs=[],
        created_at=generation.created_at,
    )


@router.get("/session/{session_id}", response_model=list[GenerationResponse])
async def list_session_generations(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Generation)
        .where(Generation.session_id == session_id)
        .options(selectinload(Generation.outputs))
        .order_by(desc(Generation.created_at))
    )
    return result.scalars().all()


@router.get("/{generation_id}", response_model=GenerationResponse)
async def get_generation(generation_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Generation)
        .where(Generation.id == generation_id)
        .options(selectinload(Generation.outputs))
    )
    gen = result.scalar_one_or_none()
    if not gen:
        raise HTTPException(status_code=404, detail="Generation not found")
    return gen


@router.post("/{generation_id}/cancel")
async def cancel_generation(generation_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Generation).where(Generation.id == generation_id))
    gen = result.scalar_one_or_none()
    if not gen:
        raise HTTPException(status_code=404, detail="Generation not found")

    if gen.status in ["complete", "failed", "cancelled"]:
        return {"status": gen.status, "message": "Cannot cancel a finished generation"}

    gen.status = "cancelled"
    await db.commit()
    return {"status": "cancelled"}


@router.patch("/outputs/{output_id}/evaluate")
async def manual_evaluate(
    output_id: str,
    payload: ManualEvaluationUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(GenerationOutput).where(GenerationOutput.id == output_id))
    output = result.scalar_one_or_none()
    if not output:
        raise HTTPException(status_code=404, detail="Output not found")

    if payload.score_visual is not None:
        output.manual_score_visual = payload.score_visual
    if payload.score_code is not None:
        output.manual_score_code = payload.score_code
    if payload.score_security is not None:
        output.manual_score_security = payload.score_security
    if payload.score_logic is not None:
        output.manual_score_logic = payload.score_logic
    if payload.notes is not None:
        output.manual_notes = payload.notes
    if payload.final_status is not None:
        output.final_status = payload.final_status

    await db.commit()
    await db.refresh(output)
    return {"updated": output_id, "final_status": output.final_status}


@router.post("/outputs/{output_id}/add-to-dataset")
async def add_output_to_dataset(output_id: str, db: AsyncSession = Depends(get_db)):
    from app.models import DatasetEntry, Generation
    result = await db.execute(
        select(GenerationOutput).where(GenerationOutput.id == output_id)
    )
    output = result.scalar_one_or_none()
    if not output:
        raise HTTPException(status_code=404, detail="Output not found")

    gen_result = await db.execute(select(Generation).where(Generation.id == output.generation_id))
    generation = gen_result.scalar_one_or_none()

    # Determine best available scores
    final_scores = {}
    if output.manual_score_visual is not None:
        final_scores = {
            "visual": output.manual_score_visual,
            "code": output.manual_score_code,
            "security": output.manual_score_security,
            "logic": output.manual_score_logic,
        }
    elif output.judge_score_visual is not None:
        final_scores = {
            "visual": output.judge_score_visual,
            "code": output.judge_score_code,
            "security": output.judge_score_security,
            "logic": output.judge_score_logic,
            "average": output.judge_average,
        }

    entry = DatasetEntry(
        output_id=output.id,
        session_id=generation.session_id if generation else "",
        domain=generation.domain if generation else "",
        instruction=generation.prompt if generation else "",
        output=output.code or "",
        model_source=output.model_id,
        scores=final_scores,
        tags=output.judge_tags or [],
    )
    db.add(entry)
    output.is_in_dataset = True
    output.final_status = "accepted"
    await db.commit()
    return {"added_to_dataset": output_id}
