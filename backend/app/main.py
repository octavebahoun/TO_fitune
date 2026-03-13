from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.config import settings
from app.db.database import init_db
from app.api.routes.config import router as config_router
from app.api.routes.sessions import router as sessions_router
from app.api.routes.generations import router as generations_router
from app.api.routes.dataset import router as dataset_router
from app.api.routes.stats import stats_router, templates_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="Dataset Studio — Fine-tuning dataset builder for specialized AI models",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(config_router, prefix="/api/v1")
app.include_router(sessions_router, prefix="/api/v1")
app.include_router(generations_router, prefix="/api/v1")
app.include_router(dataset_router, prefix="/api/v1")
app.include_router(stats_router, prefix="/api/v1")
app.include_router(templates_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"app": settings.APP_NAME, "version": settings.VERSION, "status": "running"}


@app.get("/health")
async def health():
    return {"status": "ok"}
