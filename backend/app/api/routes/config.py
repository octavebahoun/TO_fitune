from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.database import get_db
from app.models import ApiKey
from app.schemas import ApiKeyCreate, ApiKeyResponse
from app.core.security import encrypt_api_key, decrypt_api_key
from app.core.config import settings

router = APIRouter(prefix="/config", tags=["config"])


@router.get("/models")
async def list_models():
    return {"models": settings.MODELS_FIXED}


@router.get("/domains")
async def list_domains():
    return {"domains": settings.DOMAINS}


@router.post("/api-keys", response_model=ApiKeyResponse)
async def set_api_key(payload: ApiKeyCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ApiKey).where(ApiKey.provider == payload.provider))
    existing = result.scalar_one_or_none()
    encrypted = encrypt_api_key(payload.key)
    if existing:
        existing.encrypted_key = encrypted
        existing.is_active = True
        await db.commit()
        await db.refresh(existing)
        return existing
    new_key = ApiKey(provider=payload.provider, encrypted_key=encrypted)
    db.add(new_key)
    await db.commit()
    await db.refresh(new_key)
    return new_key


@router.get("/api-keys", response_model=list[ApiKeyResponse])
async def list_api_keys(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ApiKey))
    return result.scalars().all()


@router.delete("/api-keys/{provider}")
async def delete_api_key(provider: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ApiKey).where(ApiKey.provider == provider))
    key = result.scalar_one_or_none()
    if not key:
        raise HTTPException(status_code=404, detail="Key not found")
    await db.delete(key)
    await db.commit()
    return {"deleted": provider}


@router.get("/providers-status")
async def providers_status(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ApiKey).where(ApiKey.is_active == True))
    active_keys = result.scalars().all()
    active_providers = {k.provider for k in active_keys}
    status = {}
    for m in settings.MODELS_FIXED:
        status[m["id"]] = {
            "model": m,
            "available": m["provider"] in active_providers,
        }
    return {"providers": list(active_providers), "models_status": status}
