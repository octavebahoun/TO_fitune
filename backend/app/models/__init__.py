from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base
import uuid


def generate_uuid():
    return str(uuid.uuid4())


# ─── API Keys ───────────────────────────────────────────────────────────────

class ApiKey(Base):
    __tablename__ = "api_keys"

    id = Column(String, primary_key=True, default=generate_uuid)
    provider = Column(String, nullable=False, unique=True)  # openai | google | groq | openrouter
    encrypted_key = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ─── Sessions ────────────────────────────────────────────────────────────────

class GenerationSession(Base):
    __tablename__ = "generation_sessions"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    domain = Column(String, nullable=False)  # motion_design | hand_drawn | ux_ui
    judge_model = Column(String, nullable=False)
    judge_provider = Column(String, nullable=False)
    status = Column(String, default="active")  # active | archived
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    generations = relationship("Generation", back_populates="session", cascade="all, delete-orphan")
    prompt_templates = relationship("PromptTemplate", back_populates="session")


# ─── Generations ─────────────────────────────────────────────────────────────

class Generation(Base):
    __tablename__ = "generations"

    id = Column(String, primary_key=True, default=generate_uuid)
    session_id = Column(String, ForeignKey("generation_sessions.id"), nullable=False)
    prompt = Column(Text, nullable=False)
    domain = Column(String, nullable=False)
    round_number = Column(Integer, default=1)
    status = Column(String, default="pending")  # pending | generating | evaluating | complete | failed
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("GenerationSession", back_populates="generations")
    outputs = relationship("GenerationOutput", back_populates="generation", cascade="all, delete-orphan")


class GenerationOutput(Base):
    __tablename__ = "generation_outputs"

    id = Column(String, primary_key=True, default=generate_uuid)
    generation_id = Column(String, ForeignKey("generations.id"), nullable=False)
    model_id = Column(String, nullable=False)
    model_name = Column(String, nullable=False)
    provider = Column(String, nullable=False)

    # Raw output
    code = Column(Text)
    language = Column(String)
    libs = Column(JSON, default=list)
    explanation = Column(Text)

    # Self score (model evaluates itself)
    self_score_visual = Column(Float)
    self_score_code = Column(Float)
    self_score_security = Column(Float)
    self_score_logic = Column(Float)

    # Judge score (auto)
    judge_score_visual = Column(Float)
    judge_score_code = Column(Float)
    judge_score_security = Column(Float)
    judge_score_logic = Column(Float)
    judge_average = Column(Float)
    judge_comments = Column(JSON)
    judge_tags = Column(JSON, default=list)
    judge_strengths = Column(Text)
    judge_weaknesses = Column(Text)
    judge_recommendation = Column(String)  # accept | review | reject

    # Manual override
    manual_score_visual = Column(Float)
    manual_score_code = Column(Float)
    manual_score_security = Column(Float)
    manual_score_logic = Column(Float)
    manual_notes = Column(Text)

    # Final decision
    final_status = Column(String, default="pending")  # pending | accepted | modified | rejected
    is_in_dataset = Column(Boolean, default=False)

    raw_response = Column(Text)
    error = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    generation = relationship("Generation", back_populates="outputs")

    @property
    def self_score(self):
        return {
            "visual": self.self_score_visual,
            "code": self.self_score_code,
            "security": self.self_score_security,
            "logic": self.self_score_logic,
        }

    @property
    def judge_score(self):
        return {
            "visual": self.judge_score_visual,
            "code": self.judge_score_code,
            "security": self.judge_score_security,
            "logic": self.judge_score_logic,
        }

    @property
    def manual_score(self):
        return {
            "visual": self.manual_score_visual,
            "code": self.manual_score_code,
            "security": self.manual_score_security,
            "logic": self.manual_score_logic,
        }


# ─── Dataset ─────────────────────────────────────────────────────────────────

class DatasetEntry(Base):
    __tablename__ = "dataset_entries"

    id = Column(String, primary_key=True, default=generate_uuid)
    output_id = Column(String, ForeignKey("generation_outputs.id"), nullable=False)
    session_id = Column(String, ForeignKey("generation_sessions.id"), nullable=False)
    domain = Column(String, nullable=False)
    version = Column(Integer, default=1)

    # Fine-tuning format
    instruction = Column(Text, nullable=False)
    input_context = Column(Text)
    output = Column(Text, nullable=False)
    model_source = Column(String)

    scores = Column(JSON)
    tags = Column(JSON, default=list)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ─── Prompt Templates ────────────────────────────────────────────────────────

class PromptTemplate(Base):
    __tablename__ = "prompt_templates"

    id = Column(String, primary_key=True, default=generate_uuid)
    session_id = Column(String, ForeignKey("generation_sessions.id"), nullable=True)
    name = Column(String, nullable=False)
    domain = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    usage_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("GenerationSession", back_populates="prompt_templates")
