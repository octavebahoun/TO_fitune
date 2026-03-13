from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
from app.db.database import get_db
from app.models import DatasetEntry
from app.schemas import DatasetEntryResponse, DatasetExportRequest
from app.services.export_service import export_json, export_csv, export_txt, export_excel

router = APIRouter(prefix="/dataset", tags=["dataset"])


@router.get("/entries", response_model=list[DatasetEntryResponse])
async def list_entries(
    domain: Optional[str] = Query(None),
    session_id: Optional[str] = Query(None),
    min_score: Optional[float] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    query = select(DatasetEntry)
    if domain:
        query = query.where(DatasetEntry.domain == domain)
    if session_id:
        query = query.where(DatasetEntry.session_id == session_id)
    result = await db.execute(query)
    entries = result.scalars().all()
    if min_score is not None:
        entries = [e for e in entries if e.scores and e.scores.get("average", 0) >= min_score]
    return entries


@router.get("/stats")
async def dataset_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DatasetEntry))
    entries = result.scalars().all()
    by_domain = {}
    by_model = {}
    for e in entries:
        by_domain[e.domain] = by_domain.get(e.domain, 0) + 1
        by_model[e.model_source] = by_model.get(e.model_source, 0) + 1
    return {
        "total": len(entries),
        "by_domain": by_domain,
        "by_model": by_model,
    }


@router.post("/export")
async def export_dataset(payload: DatasetExportRequest, db: AsyncSession = Depends(get_db)):
    query = select(DatasetEntry)
    if payload.domain:
        query = query.where(DatasetEntry.domain == payload.domain)
    if payload.session_id:
        query = query.where(DatasetEntry.session_id == payload.session_id)
    result = await db.execute(query)
    entries = result.scalars().all()

    if payload.min_score is not None:
        entries = [e for e in entries if e.scores and e.scores.get("average", 0) >= payload.min_score]

    fmt = payload.format.lower()
    if fmt == "json":
        content = export_json(entries)
        media_type = "application/json"
        filename = "dataset.json"
    elif fmt == "csv":
        content = export_csv(entries)
        media_type = "text/csv"
        filename = "dataset.csv"
    elif fmt == "txt":
        content = export_txt(entries)
        media_type = "text/plain"
        filename = "dataset.txt"
    elif fmt == "excel":
        content = export_excel(entries)
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        filename = "dataset.xlsx"
    else:
        content = export_json(entries)
        media_type = "application/json"
        filename = "dataset.json"

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
