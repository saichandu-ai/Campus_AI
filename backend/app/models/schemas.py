from typing import Literal, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    database: Literal["ok", "error"]
    mode: Literal["live", "demo"]
    gemini_configured: bool
    model: str


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=10000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=6000, description="User prompt for Buddy AI")
    history: list[ChatMessage] = Field(default_factory=list, max_length=30)
    context: Optional[str] = Field(default=None, max_length=1500)
    mode: Literal["learn", "practice", "exam", "coding"] = "learn"
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    document_text: Optional[str] = Field(default=None, max_length=25000)
    document_name: Optional[str] = Field(default=None, max_length=255)


class ChatResponse(BaseModel):
    reply: str
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class StudyPlanRequest(BaseModel):
    learning_goal: str = Field(..., min_length=2, max_length=500)
    days: int = Field(..., ge=1, le=30)
    daily_hours: float = Field(..., gt=0.25, le=16)
    skill_level: Literal["Beginner", "Intermediate", "Advanced"]
    additional_instructions: Optional[str] = Field(default="", max_length=1000)


class StudyDayPlan(BaseModel):
    day: int
    title: str
    objectives: list[str]
    activities: list[str]
    practice_suggestions: list[str]
    estimated_duration: str
    revision_recommendations: str


class StudyPlanResponse(BaseModel):
    goal: str
    summary: str
    total_days: int
    daily_hours: float
    skill_level: str
    days: list[StudyDayPlan]
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class DocumentExtractResponse(BaseModel):
    filename: str
    file_type: Literal["pdf", "txt", "docx"]
    char_count: int
    word_count: int
    extracted_text: str
    preview: str


class DocumentActionRequest(BaseModel):
    document_name: str = Field(..., min_length=1, max_length=255)
    document_text: str = Field(..., min_length=10, max_length=25000)
    action: Literal["summarize", "explain", "concepts", "ask"]
    question: Optional[str] = Field(default=None, max_length=2000)
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"


class DocumentActionResponse(BaseModel):
    action: str
    result: str
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class QuizGenerateRequest(BaseModel):
    topic: Optional[str] = Field(default=None, max_length=300)
    document_text: Optional[str] = Field(default=None, max_length=25000)
    document_name: Optional[str] = Field(default=None, max_length=255)
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    num_questions: int = Field(default=5, ge=1, le=10)


class QuizQuestion(BaseModel):
    id: str
    question: str
    options: list[str] = Field(..., min_length=2, max_length=6)
    correct_index: int = Field(..., ge=0)
    explanation: str
    topic_tag: str


class QuizGenerateResponse(BaseModel):
    title: str
    difficulty: str
    questions: list[QuizQuestion]
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class FlashcardGenerateRequest(BaseModel):
    topic: Optional[str] = Field(default=None, max_length=300)
    document_text: Optional[str] = Field(default=None, max_length=25000)
    document_name: Optional[str] = Field(default=None, max_length=255)
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    num_cards: int = Field(default=6, ge=2, le=15)


class FlashcardItem(BaseModel):
    id: str
    front: str
    back: str
    topic_tag: str


class FlashcardGenerateResponse(BaseModel):
    title: str
    cards: list[FlashcardItem]
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class MindMapNode(BaseModel):
    id: str
    label: str
    summary: Optional[str] = ""
    children: list["MindMapNode"] = Field(default_factory=list)


MindMapNode.model_rebuild()


class MindMapGenerateRequest(BaseModel):
    topic: Optional[str] = Field(default=None, max_length=300)
    document_text: Optional[str] = Field(default=None, max_length=25000)
    document_name: Optional[str] = Field(default=None, max_length=255)


class MindMapGenerateResponse(BaseModel):
    title: str
    root: MindMapNode
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None


class StudyMaterialRequest(BaseModel):
    topic: Optional[str] = Field(default=None, max_length=300)
    document_text: Optional[str] = Field(default=None, max_length=25000)
    document_name: Optional[str] = Field(default=None, max_length=255)
    material_type: Literal[
        "concise_notes",
        "definitions",
        "key_points",
        "revision_summary",
        "qa_sheet",
        "formula_sheet",
        "topic_outline",
    ] = "concise_notes"
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"


class StudyMaterialResponse(BaseModel):
    title: str
    material_type: str
    content: str
    mode: Literal["live", "demo"]
    model: str
    notice: Optional[str] = None
