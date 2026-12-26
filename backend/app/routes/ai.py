from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from app.services.rate_limit import rate_limit_ai
from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    DocumentActionRequest,
    DocumentActionResponse,
    DocumentExtractResponse,
    FlashcardGenerateRequest,
    FlashcardGenerateResponse,
    MindMapGenerateRequest,
    MindMapGenerateResponse,
    QuizGenerateRequest,
    QuizGenerateResponse,
    StudyMaterialRequest,
    StudyMaterialResponse,
    StudyPlanRequest,
    StudyPlanResponse,
)
from app.services.document_service import DocumentValidationError, extract_document_content
from app.services.gemini_service import (
    AIServiceError,
    generate_chat_reply,
    generate_flashcards,
    generate_mindmap,
    generate_quiz,
    generate_study_material,
    generate_study_plan,
    process_document_action,
)

router = APIRouter(prefix="/api/ai", tags=["ai"], dependencies=[Depends(rate_limit_ai)])


@router.post("/chat", response_model=ChatResponse)
def ai_chat(request: ChatRequest) -> ChatResponse:
    try:
        return generate_chat_reply(
            message=request.message,
            history=request.history,
            context=request.context,
            mode=request.mode,
            level=request.level,
            document_text=request.document_text,
            document_name=request.document_name,
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/plan", response_model=StudyPlanResponse)
def ai_study_plan(request: StudyPlanRequest) -> StudyPlanResponse:
    try:
        return generate_study_plan(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/document/extract", response_model=DocumentExtractResponse)
async def ai_document_extract(file: UploadFile = File(...)) -> DocumentExtractResponse:
    try:
        return await extract_document_content(file)
    except DocumentValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/document/action", response_model=DocumentActionResponse)
def ai_document_action(request: DocumentActionRequest) -> DocumentActionResponse:
    try:
        return process_document_action(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/quiz", response_model=QuizGenerateResponse)
def ai_quiz(request: QuizGenerateRequest) -> QuizGenerateResponse:
    try:
        return generate_quiz(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/flashcards", response_model=FlashcardGenerateResponse)
def ai_flashcards(request: FlashcardGenerateRequest) -> FlashcardGenerateResponse:
    try:
        return generate_flashcards(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/mindmap", response_model=MindMapGenerateResponse)
def ai_mindmap(request: MindMapGenerateRequest) -> MindMapGenerateResponse:
    try:
        return generate_mindmap(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/study-material", response_model=StudyMaterialResponse)
def ai_study_material(request: StudyMaterialRequest) -> StudyMaterialResponse:
    try:
        return generate_study_material(request)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
