from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "Dataset Studio"
    VERSION: str = "1.0.0"
    DEBUG: bool = False

    DATABASE_URL: str = "sqlite+aiosqlite:///./dataset_studio.db"

    SECRET_KEY: str = "dataset-studio-secret-key-change-in-prod"
    ENCRYPTION_KEY: Optional[str] = None

    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    MODELS_FIXED: list[dict] = [
        {"id": "gpt-4o", "name": "GPT-4o", "provider": "openai", "description": "Référence code + logique"},
        {"id": "o3-mini", "name": "O3 Mini", "provider": "openai", "description": "Raisonnement poussé"},
        {"id": "gemini-2.5-pro", "name": "Gemini 2.5 Pro", "provider": "google", "description": "Long contexte, excellent code"},
        {"id": "gemini-2.0-flash", "name": "Gemini 2.0 Flash", "provider": "google", "description": "Rapide, bon rapport qualité"},
        {"id": "llama-3.3-70b-versatile", "name": "Llama 3.3 70B", "provider": "groq", "description": "Rapide, solide"},
        {"id": "qwen/qwen3-32b", "name": "Qwen3 32B", "provider": "groq", "description": "Très bon en code"},
        {"id": "moonshotai/kimi-k2-instruct-0905", "name": "Kimi K2", "provider": "groq", "description": "Bon raisonnement"},
        {"id": "qwen/qwen3-coder:free", "name": "Qwen3 Coder", "provider": "openrouter", "description": "Spécialisé code"},
        {"id": "nvidia/nemotron-super-49b-v1:free", "name": "Nemotron Super 49B", "provider": "openrouter", "description": "Puissant, gratuit"},
        {"id": "qwen/qwen3-235b-a22b:free", "name": "Qwen3 235B", "provider": "openrouter", "description": "Équilibré, gratuit"},
    ]

    DEFAULT_JUDGE_MODEL: str = "gpt-4o"
    DEFAULT_JUDGE_PROVIDER: str = "openai"

    DOMAINS: list[dict] = [
        {
            "id": "motion_design",
            "name": "Motion Design by Code",
            "description": "Animations fluides, transitions soignées, timing précis. Code orienté performance, utilisation experte de CSS animations, GSAP, Framer Motion ou Three.js selon le besoin.",
            "icon": "⚡"
        },
        {
            "id": "hand_drawn",
            "name": "Hand-drawn Sketch",
            "description": "Style esquisse, trait irrégulier, texture organique. SVG artisanal, filtres CSS créatifs, rendu qui imite le dessin à la main tout en restant du code propre.",
            "icon": "✏️"
        },
        {
            "id": "ux_ui",
            "name": "UX/UI Design",
            "description": "Interface intuitive, hiérarchie visuelle claire, accessibilité respectée, composants réutilisables, expérience utilisateur fluide et cohérente.",
            "icon": "🎨"
        },
    ]

    HISTORY_DEPTH: int = 5

    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()
