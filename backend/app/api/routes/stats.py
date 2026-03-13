from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.db.database import get_db
from app.models import GenerationOutput, Generation, DatasetEntry, PromptTemplate
from app.schemas import PromptTemplateCreate, PromptTemplateResponse

router = APIRouter(tags=["stats-templates"])

# ─── Stats ───────────────────────────────────────────────────────────────────

stats_router = APIRouter(prefix="/stats", tags=["stats"])


@stats_router.get("/overview")
async def stats_overview(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(GenerationOutput).where(GenerationOutput.judge_average != None))
    outputs = result.scalars().all()

    model_stats = {}
    for o in outputs:
        if o.model_id not in model_stats:
            model_stats[o.model_id] = {
                "model_id": o.model_id,
                "model_name": o.model_name,
                "provider": o.provider,
                "scores": [],
                "visual": [], "code": [], "security": [], "logic": [],
                "accepted": 0, "rejected": 0, "total": 0,
            }
        s = model_stats[o.model_id]
        s["scores"].append(o.judge_average)
        if o.judge_score_visual: s["visual"].append(o.judge_score_visual)
        if o.judge_score_code: s["code"].append(o.judge_score_code)
        if o.judge_score_security: s["security"].append(o.judge_score_security)
        if o.judge_score_logic: s["logic"].append(o.judge_score_logic)
        if o.final_status == "accepted": s["accepted"] += 1
        elif o.final_status == "rejected": s["rejected"] += 1
        s["total"] += 1

    summary = []
    for m in model_stats.values():
        avg = lambda lst: round(sum(lst) / len(lst), 2) if lst else None
        summary.append({
            "model_id": m["model_id"],
            "model_name": m["model_name"],
            "provider": m["provider"],
            "total": m["total"],
            "avg_overall": avg(m["scores"]),
            "avg_visual": avg(m["visual"]),
            "avg_code": avg(m["code"]),
            "avg_security": avg(m["security"]),
            "avg_logic": avg(m["logic"]),
            "accepted": m["accepted"],
            "rejected": m["rejected"],
        })

    summary.sort(key=lambda x: x["avg_overall"] or 0, reverse=True)

    # Dataset stats
    ds_result = await db.execute(select(DatasetEntry))
    dataset_entries = ds_result.scalars().all()
    by_domain = {}
    for e in dataset_entries:
        by_domain[e.domain] = by_domain.get(e.domain, 0) + 1

    return {
        "model_stats": summary,
        "dataset_total": len(dataset_entries),
        "dataset_by_domain": by_domain,
        "top_model": summary[0]["model_id"] if summary else None,
    }


@stats_router.get("/session/{session_id}/leaderboard")
async def session_leaderboard(session_id: str, db: AsyncSession = Depends(get_db)):
    from app.services.generation_service import get_session_leaderboard
    return await get_session_leaderboard(db, session_id)


# ─── Prompt Templates ────────────────────────────────────────────────────────

templates_router = APIRouter(prefix="/templates", tags=["templates"])


@templates_router.post("", response_model=PromptTemplateResponse)
async def create_template(payload: PromptTemplateCreate, db: AsyncSession = Depends(get_db)):
    template = PromptTemplate(**payload.model_dump())
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@templates_router.get("", response_model=list[PromptTemplateResponse])
async def list_templates(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PromptTemplate).order_by(desc(PromptTemplate.usage_count)))
    return result.scalars().all()


@templates_router.get("/{domain}", response_model=list[PromptTemplateResponse])
async def list_templates_by_domain(domain: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PromptTemplate).where(PromptTemplate.domain == domain).order_by(desc(PromptTemplate.usage_count))
    )
    return result.scalars().all()


@templates_router.delete("/{template_id}")
async def delete_template(template_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PromptTemplate).where(PromptTemplate.id == template_id))
    t = result.scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    await db.delete(t)
    await db.commit()
    return {"deleted": template_id}
