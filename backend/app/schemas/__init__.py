from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


# ─── API Keys ────────────────────────────────────────────────────────────────

class ApiKeyCreate(BaseModel):
    provider: str
    key: str


class ApiKeyResponse(BaseModel):
    id: str
    provider: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Sessions ────────────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    name: str
    domain: str
    judge_model: Optional[str] = "gpt-4o"
    judge_provider: Optional[str] = "openai"


class SessionResponse(BaseModel):
    id: str
    name: str
    domain: str
    judge_model: str
    judge_provider: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Generation ──────────────────────────────────────────────────────────────

class GenerationCreate(BaseModel):
    session_id: str
    prompt: str
    selected_models: Optional[List[str]] = None  # None = all active models


class ScoreSet(BaseModel):
    visual: Optional[float] = None
    code: Optional[float] = None
    security: Optional[float] = None
    logic: Optional[float] = None


class GenerationOutputResponse(BaseModel):
    id: str
    model_id: str
    model_name: str
    provider: str
    code: Optional[str]
    language: Optional[str]
    libs: Optional[List[str]]
    explanation: Optional[str]
    self_score: Optional[ScoreSet] = None
    judge_score: Optional[ScoreSet] = None
    judge_average: Optional[float]
    judge_comments: Optional[dict]
    judge_tags: Optional[List[str]]
    judge_strengths: Optional[str]
    judge_weaknesses: Optional[str]
    judge_recommendation: Optional[str]
    manual_score: Optional[ScoreSet] = None
    manual_notes: Optional[str] = None
    final_status: str
    is_in_dataset: bool
    error: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
        protected_namespaces = ()


class GenerationResponse(BaseModel):
    id: str
    session_id: str
    prompt: str
    domain: str
    round_number: int
    status: str
    outputs: List[GenerationOutputResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Manual Evaluation ───────────────────────────────────────────────────────

class ManualEvaluationUpdate(BaseModel):
    score_visual: Optional[float] = Field(None, ge=0, le=10)
    score_code: Optional[float] = Field(None, ge=0, le=10)
    score_security: Optional[float] = Field(None, ge=0, le=10)
    score_logic: Optional[float] = Field(None, ge=0, le=10)
    notes: Optional[str] = None
    final_status: Optional[str] = None  # accepted | modified | rejected


# ─── Dataset ─────────────────────────────────────────────────────────────────

class DatasetEntryResponse(BaseModel):
    id: str
    output_id: str
    session_id: str
    domain: str
    version: int
    instruction: str
    input_context: Optional[str]
    output: str
    model_source: Optional[str]
    scores: Optional[dict]
    tags: Optional[List[str]]
    created_at: datetime

    class Config:
        from_attributes = True
        protected_namespaces = ()


class DatasetExportRequest(BaseModel):
    format: str  # json | csv | excel | txt
    domain: Optional[str] = None
    session_id: Optional[str] = None
    min_score: Optional[float] = None


# ─── Prompt Templates ────────────────────────────────────────────────────────

class PromptTemplateCreate(BaseModel):
    name: str
    domain: str
    content: str
    session_id: Optional[str] = None


class PromptTemplateResponse(BaseModel):
    id: str
    name: str
    domain: str
    content: str
    usage_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Stats ───────────────────────────────────────────────────────────────────

class ModelStats(BaseModel):
    model_id: str
    model_name: str
    total_generations: int
    avg_visual: Optional[float]
    avg_code: Optional[float]
    avg_security: Optional[float]
    avg_logic: Optional[float]
    avg_overall: Optional[float]
    accepted_count: int
    rejected_count: int

    model_config = {"protected_namespaces": ()}


class DomainStats(BaseModel):
    domain: str
    total_entries: int
    avg_score: Optional[float]
    model_breakdown: List[ModelStats]

    model_config = {"protected_namespaces": ()}


class GlobalStats(BaseModel):
    total_generations: int
    total_dataset_entries: int
    total_sessions: int
    domain_stats: List[DomainStats]
    top_model: Optional[str]
