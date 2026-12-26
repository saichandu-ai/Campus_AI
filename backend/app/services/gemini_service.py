import json
import logging
import time
from functools import lru_cache
from typing import Optional
from google import genai
from google.genai import types
from pydantic import BaseModel

from app.configuration.settings import settings
from app.models.schemas import (
    ChatMessage,
    ChatResponse,
    DocumentActionRequest,
    DocumentActionResponse,
    FlashcardGenerateRequest,
    FlashcardGenerateResponse,
    FlashcardItem,
    MindMapGenerateRequest,
    MindMapGenerateResponse,
    MindMapNode,
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizQuestion,
    StudyDayPlan,
    StudyMaterialRequest,
    StudyMaterialResponse,
    StudyPlanRequest,
    StudyPlanResponse,
)

logger = logging.getLogger(__name__)

DEMO_NOTICE = (
    "Demo Mode active: GEMINI_API_KEY is not configured in backend/.env. "
    "Responses below are local sample previews, not live Gemini AI output."
)

LEARNING_MODE_INSTRUCTIONS = {
    "learn": (
        "LEARN MODE: Explain concepts from the basics in clear, simple English. "
        "Break complicated topics into small digestible parts, use everyday analogies, "
        "and include a concrete example."
    ),
    "practice": (
        "PRACTICE MODE: Help the student actively practice. When they ask for practice, "
        "give targeted questions. If they are solving a problem, give a helpful hint BEFORE "
        "revealing the full solution. When they submit an answer, evaluate it, explain any mistakes, "
        "and give constructive improvement suggestions."
    ),
    "exam": (
        "EXAM PREPARATION MODE: Focus on exam readiness. Generate topic-based short-answer "
        "and long-answer practice questions, concise revision summaries, key formulas/definitions, "
        "and highlight weak areas if performance context is provided."
    ),
    "coding": (
        "CODING MENTOR MODE: Guide the student on programming problems. Always explain the logic "
        "and approach BEFORE showing full code. Give progressive hints when appropriate. "
        "If code is submitted, review it, identify bugs and explain why they occur, and analyze "
        "time and space complexity."
    ),
}


class AIServiceError(Exception):
    """Raised when an AI provider call fails."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class _GeneratedStudyPlanPayload(BaseModel):
    summary: str
    days: list[StudyDayPlan]


class _GeneratedQuizPayload(BaseModel):
    title: str
    questions: list[QuizQuestion]


class _GeneratedFlashcardsPayload(BaseModel):
    title: str
    cards: list[FlashcardItem]


class _GeneratedMindMapPayload(BaseModel):
    title: str
    root: MindMapNode


@lru_cache(maxsize=1)
def _get_client() -> genai.Client:
    timeout_ms = int(max(5.0, settings.gemini_timeout_seconds) * 1000)
    return genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=timeout_ms),
    )


FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite"


def _invoke_gemini(contents, config: types.GenerateContentConfig) -> str:
    """Centralized Gemini invocation with controlled retry, model-deprecation fallback, rate-limit, auth, and timeout handling."""
    last_exc = None
    active_model = settings.gemini_model
    for attempt in range(3):
        try:
            client = _get_client()
            response = client.models.generate_content(
                model=active_model,
                contents=contents,
                config=config,
            )
            text = (response.text or "").strip()
            if not text:
                raise AIServiceError(
                    "Gemini returned an empty response. Please try rephrasing or retrying.",
                    status_code=502,
                )
            return text
        except AIServiceError:
            raise
        except TimeoutError as exc:
            last_exc = exc
            if attempt == 0:
                time.sleep(0.4)
                continue
            logger.exception("Gemini request timed out")
            raise AIServiceError(
                "Gemini request timed out. Please try again in a moment.",
                status_code=504,
            ) from exc
        except Exception as exc:
            last_exc = exc
            msg = str(exc).lower()
            if (
                ("404" in msg or "not_found" in msg or "no longer available" in msg)
                and active_model != FALLBACK_GEMINI_MODEL
            ):
                logger.warning(
                    "Configured model %s unavailable for this key; falling back to %s",
                    active_model,
                    FALLBACK_GEMINI_MODEL,
                )
                active_model = FALLBACK_GEMINI_MODEL
                continue
            if ("503" in msg or "unavailable" in msg or "timeout" in msg) and attempt == 0:
                time.sleep(0.4)
                continue
            logger.exception("Gemini invocation failed")
            if "429" in msg or "resource_exhausted" in msg or "quota" in msg or "rate" in msg:
                raise AIServiceError(
                    "Gemini API rate limit or quota exceeded. Please wait a few seconds and retry.",
                    status_code=429,
                ) from exc
            if "401" in msg or "403" in msg or "api_key" in msg or "permission" in msg:
                raise AIServiceError(
                    "Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in backend/.env.",
                    status_code=401,
                ) from exc
            if "deadline" in msg or "timeout" in msg:
                raise AIServiceError(
                    "Gemini request timed out. Please try again.",
                    status_code=504,
                ) from exc
            raise AIServiceError(
                "Gemini AI service encountered an error. Please try again.",
                status_code=502,
            ) from exc
    raise AIServiceError("Gemini AI service is temporarily unavailable.", status_code=503) from last_exc


def _format_hours(hours: float) -> str:
    total_minutes = int(round(hours * 60))
    hrs, mins = divmod(total_minutes, 60)
    if hrs and mins:
        return f"{hrs}h {mins}m"
    if hrs:
        return f"{hrs}h"
    return f"{mins}m"


def _build_demo_chat_reply(
    message: str,
    mode: str = "learn",
    level: str = "Beginner",
    document_name: Optional[str] = None,
) -> ChatResponse:
    doc_note = f" (referencing uploaded document: {document_name})" if document_name else ""
    reply = (
        f"[Demo Mode • {mode.title()} Mode • {level}]{doc_note}\n\n"
        f"Question: \"{message.strip()}\"\n\n"
        "In live Gemini mode, Buddy tailors this response to your selected learning mode:\n"
        "- Learn: Step-by-step plain-English explanation + analogy\n"
        "- Practice: Progressive hints & answer evaluation\n"
        "- Exam Prep: Short/long-answer drills & revision summary\n"
        "- Coding Mentor: Logic first, bug analysis & Big-O complexity\n\n"
        "Add GEMINI_API_KEY in backend/.env for live Gemini tutoring."
    )
    return ChatResponse(
        reply=reply,
        mode="demo",
        model=settings.gemini_model,
        notice=DEMO_NOTICE,
    )


def _build_demo_study_plan(req: StudyPlanRequest) -> StudyPlanResponse:
    duration_label = _format_hours(req.daily_hours)
    days: list[StudyDayPlan] = []

    for day_num in range(1, req.days + 1):
        if day_num == 1:
            phase = "Foundations & Core Concepts"
        elif day_num == req.days:
            phase = "Synthesis, Review & Mini-Assessment"
        elif day_num <= max(2, req.days // 2):
            phase = "Guided Practice & Skill Building"
        else:
            phase = "Applied Problem Solving & Deepening"

        days.append(
            StudyDayPlan(
                day=day_num,
                title=f"Day {day_num}: {phase} — {req.learning_goal}",
                objectives=[
                    f"Understand key {req.skill_level.lower()}-level principles for Day {day_num} of {req.learning_goal}",
                    "Complete targeted exercises and document key takeaways",
                ],
                activities=[
                    f"Study core material on {req.learning_goal} ({duration_label} split into focus blocks)",
                    "Write concise summary notes in your own words",
                ],
                practice_suggestions=[
                    f"Solve 2–3 {req.skill_level.lower()}-level practice problems",
                    "Test your recall without looking at notes",
                ],
                estimated_duration=duration_label,
                revision_recommendations="Spend the final 10–15 minutes reviewing flashcards or key mistakes from today.",
            )
        )

    return StudyPlanResponse(
        goal=req.learning_goal,
        summary=(
            f"[Demo Mode Preview] A {req.days}-day {req.skill_level.lower()} study roadmap for "
            f"\"{req.learning_goal}\" at {duration_label}/day."
        ),
        total_days=req.days,
        daily_hours=req.daily_hours,
        skill_level=req.skill_level,
        days=days,
        mode="demo",
        model=settings.gemini_model,
        notice=DEMO_NOTICE,
    )


def generate_chat_reply(
    message: str,
    history: list[ChatMessage],
    context: Optional[str] = None,
    mode: str = "learn",
    level: str = "Beginner",
    document_text: Optional[str] = None,
    document_name: Optional[str] = None,
) -> ChatResponse:
    if not settings.is_gemini_configured:
        return _build_demo_chat_reply(
            message=message,
            mode=mode,
            level=level,
            document_name=document_name,
        )

    mode_guide = LEARNING_MODE_INSTRUCTIONS.get(mode, LEARNING_MODE_INSTRUCTIONS["learn"])
    system_instruction = (
        "You are Buddy, the CampusAI AI Tutor—a calm, encouraging, and deeply knowledgeable "
        "learning companion for students across programming, mathematics, science, technology, "
        "and general academics.\n"
        f"- Explanation Level: {level}\n"
        f"- Active Mode: {mode_guide}\n"
        "- Remember relevant context from the current conversation and handle follow-up questions naturally."
    )

    if context:
        system_instruction += f"\n\nStudent Context: {context}"

    if document_text:
        system_instruction += (
            f"\n\nUploaded Learning Material ({document_name or 'Document'}):\n"
            "Answer document-specific questions strictly using the material below. "
            "If something is not covered in the uploaded material, state that clearly instead of inventing facts.\n"
            f"---\n{document_text[:18000]}\n---"
        )

    contents: list[types.Content] = []
    for item in history[-12:]:
        role = "user" if item.role == "user" else "model"
        contents.append(
            types.Content(
                role=role,
                parts=[types.Part.from_text(text=item.content)],
            )
        )
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=message)],
        )
    )

    reply_text = _invoke_gemini(
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.65,
        ),
    )
    return ChatResponse(
        reply=reply_text,
        mode="live",
        model=settings.gemini_model,
        notice=None,
    )


def generate_study_plan(req: StudyPlanRequest) -> StudyPlanResponse:
    if not settings.is_gemini_configured:
        return _build_demo_study_plan(req)

    duration_label = _format_hours(req.daily_hours)
    prompt = (
        f"Create a structured, realistic {req.days}-day study plan for a student.\n"
        f"- Learning Goal: {req.learning_goal}\n"
        f"- Available Days: {req.days}\n"
        f"- Daily Study Time: {duration_label} ({req.daily_hours} hours/day)\n"
        f"- Current Skill Level: {req.skill_level}\n"
        f"- Additional Instructions: {req.additional_instructions or 'None'}\n\n"
        "Requirements:\n"
        f"- Produce exactly {req.days} day entries numbered 1 through {req.days}.\n"
        "- Each day must include: day (int), title (str), objectives (list of 2-3 strings), "
        "activities (list of 2-4 actionable tasks), practice_suggestions (list of 1-3 concrete exercises), "
        f"estimated_duration (e.g. '{duration_label}'), and revision_recommendations (str).\n"
        "- Tailor depth and pacing to the student's skill level and daily hours."
    )

    try:
        raw_text = _invoke_gemini(
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "You are an expert academic curriculum designer. "
                    "Return valid JSON matching the requested schema."
                ),
                response_mime_type="application/json",
                response_schema=_GeneratedStudyPlanPayload,
                temperature=0.5,
            ),
        )
        parsed = _GeneratedStudyPlanPayload.model_validate(json.loads(raw_text))
        return StudyPlanResponse(
            goal=req.learning_goal,
            summary=parsed.summary,
            total_days=req.days,
            daily_hours=req.daily_hours,
            skill_level=req.skill_level,
            days=parsed.days,
            mode="live",
            model=settings.gemini_model,
            notice=None,
        )
    except AIServiceError:
        raise
    except (json.JSONDecodeError, ValueError) as exc:
        logger.exception("Invalid JSON from Gemini study plan")
        raise AIServiceError(
            "Gemini returned malformed study plan JSON. Please try again.",
            status_code=502,
        ) from exc


def process_document_action(req: DocumentActionRequest) -> DocumentActionResponse:
    if not settings.is_gemini_configured:
        excerpt = req.document_text[:260].replace("\n", " ")
        return DocumentActionResponse(
            action=req.action,
            result=(
                f"[Demo Mode • {req.action.title()} for {req.document_name}]\n\n"
                f"Document excerpt: \"{excerpt}...\"\n\n"
                "Add GEMINI_API_KEY in backend/.env to run live Gemini document analysis."
            ),
            mode="demo",
            model=settings.gemini_model,
            notice=DEMO_NOTICE,
        )

    action_prompts = {
        "summarize": "Provide a clear, structured summary with key takeaways based strictly on the document.",
        "explain": f"Explain the difficult sections of this document in simple English at a {req.level} level.",
        "concepts": "Identify and briefly define the most important concepts and terms in this document.",
        "ask": f"Answer this student question strictly using the uploaded document: {req.question or 'Summarize the main point.'}",
    }

    prompt = (
        f"Document Name: {req.document_name}\n"
        f"Task: {action_prompts[req.action]}\n\n"
        f"Document Content:\n---\n{req.document_text[:22000]}\n---"
    )

    result_text = _invoke_gemini(
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=(
                "You are Buddy, an AI study tutor. Base your response strictly on the "
                "uploaded document content. If the document does not contain the answer, say so clearly."
            ),
            temperature=0.35,
        ),
    )
    return DocumentActionResponse(
        action=req.action,
        result=result_text,
        mode="live",
        model=settings.gemini_model,
        notice=None,
    )


def generate_quiz(req: QuizGenerateRequest) -> QuizGenerateResponse:
    subject = (req.topic or "").strip() or (req.document_name or "Uploaded Material")
    if not req.topic and not req.document_text:
        raise AIServiceError("Please provide a topic or upload a document to generate a quiz.", status_code=400)

    if not settings.is_gemini_configured:
        questions = [
            QuizQuestion(
                id=f"q_{i}",
                question=f"[Demo Mode] Sample {req.difficulty} question {i} about {subject}: Which approach best reinforces understanding?",
                options=[
                    "Active recall & testing yourself",
                    "Passive re-reading without notes",
                    "Skipping foundational concepts",
                    "Cramming only before the exam",
                ],
                correct_index=0,
                explanation="Active recall strengthens memory retrieval and highlights gaps early.",
                topic_tag=subject[:40],
            )
            for i in range(1, req.num_questions + 1)
        ]
        return QuizGenerateResponse(
            title=f"{subject} ({req.difficulty} Quiz)",
            difficulty=req.difficulty,
            questions=questions,
            mode="demo",
            model=settings.gemini_model,
            notice=DEMO_NOTICE,
        )

    source_block = (
        f"Base the questions strictly on this uploaded document ({req.document_name or 'Document'}):\n"
        f"---\n{req.document_text[:18000]}\n---"
        if req.document_text
        else f"Topic: {req.topic}"
    )

    prompt = (
        f"Generate exactly {req.num_questions} multiple-choice quiz questions at {req.difficulty} difficulty.\n"
        f"{source_block}\n\n"
        "Requirements:\n"
        "- Each question must have: id (e.g. 'q_1'), question (str), options (list of 4 distinct choices), "
        "correct_index (0-based integer 0..3), explanation (clear explanation of why the answer is right), "
        "and topic_tag (short concept label)."
    )

    try:
        raw_text = _invoke_gemini(
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are an expert educator. Return valid JSON matching the quiz schema.",
                response_mime_type="application/json",
                response_schema=_GeneratedQuizPayload,
                temperature=0.5,
            ),
        )
        parsed = _GeneratedQuizPayload.model_validate(json.loads(raw_text))
        return QuizGenerateResponse(
            title=parsed.title or f"{subject} Quiz",
            difficulty=req.difficulty,
            questions=parsed.questions[: req.num_questions],
            mode="live",
            model=settings.gemini_model,
            notice=None,
        )
    except AIServiceError:
        raise
    except (json.JSONDecodeError, ValueError) as exc:
        logger.exception("Invalid JSON from Gemini quiz")
        raise AIServiceError("Gemini returned malformed quiz JSON. Please retry.", status_code=502) from exc


def generate_flashcards(req: FlashcardGenerateRequest) -> FlashcardGenerateResponse:
    subject = (req.topic or "").strip() or (req.document_name or "Uploaded Material")
    if not req.topic and not req.document_text:
        raise AIServiceError("Please provide a topic or select an uploaded document.", status_code=400)

    if not settings.is_gemini_configured:
        cards = [
            FlashcardItem(
                id=f"fc_{i}",
                front=f"[Demo Mode] Key concept {i} in {subject}: What is the core principle?",
                back=f"Sample explanation {i} for {subject} at {req.difficulty} level. Add GEMINI_API_KEY in backend/.env for live Gemini flashcards.",
                topic_tag=subject[:35],
            )
            for i in range(1, req.num_cards + 1)
        ]
        return FlashcardGenerateResponse(
            title=f"{subject} Flashcards",
            cards=cards,
            mode="demo",
            model=settings.gemini_model,
            notice=DEMO_NOTICE,
        )

    source_block = (
        f"Base flashcards strictly on this uploaded document ({req.document_name or 'Document'}):\n"
        f"---\n{req.document_text[:18000]}\n---"
        if req.document_text
        else f"Topic: {req.topic}"
    )
    prompt = (
        f"Generate exactly {req.num_cards} study flashcards at {req.difficulty} level.\n"
        f"{source_block}\n\n"
        "Each card must have: id ('fc_1', ...), front (concise question or concept), "
        "back (clear, memorable answer/explanation), and topic_tag (short tag)."
    )

    try:
        raw_text = _invoke_gemini(
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are an expert study coach. Return valid JSON matching the flashcard schema.",
                response_mime_type="application/json",
                response_schema=_GeneratedFlashcardsPayload,
                temperature=0.5,
            ),
        )
        parsed = _GeneratedFlashcardsPayload.model_validate(json.loads(raw_text))
        return FlashcardGenerateResponse(
            title=parsed.title or f"{subject} Flashcards",
            cards=parsed.cards[: req.num_cards],
            mode="live",
            model=settings.gemini_model,
            notice=None,
        )
    except AIServiceError:
        raise
    except (json.JSONDecodeError, ValueError) as exc:
        logger.exception("Invalid JSON from Gemini flashcards")
        raise AIServiceError("Gemini returned malformed flashcard JSON. Please retry.", status_code=502) from exc


def generate_mindmap(req: MindMapGenerateRequest) -> MindMapGenerateResponse:
    subject = (req.topic or "").strip() or (req.document_name or "Study Topic")
    if not req.topic and not req.document_text:
        raise AIServiceError("Please provide a topic or select an uploaded document.", status_code=400)

    if not settings.is_gemini_configured:
        root = MindMapNode(
            id="root",
            label=subject,
            summary="Core concept overview (Demo Mode)",
            children=[
                MindMapNode(
                    id="b1",
                    label="Foundations",
                    summary="Core definitions & mental models",
                    children=[
                        MindMapNode(id="b1_1", label="Key Terminology", summary="Essential terms"),
                        MindMapNode(id="b1_2", label="First Principles", summary="How it works"),
                    ],
                ),
                MindMapNode(
                    id="b2",
                    label="Applications",
                    summary="Real-world examples & practice",
                    children=[
                        MindMapNode(id="b2_1", label="Use Cases", summary="Where it applies"),
                        MindMapNode(id="b2_2", label="Common Pitfalls", summary="Mistakes to avoid"),
                    ],
                ),
                MindMapNode(
                    id="b3",
                    label="Revision Strategy",
                    summary="Active recall & spaced repetition",
                    children=[
                        MindMapNode(id="b3_1", label="Practice Drills", summary="Test yourself"),
                    ],
                ),
            ],
        )
        return MindMapGenerateResponse(
            title=f"{subject} Mind Map",
            root=root,
            mode="demo",
            model=settings.gemini_model,
            notice=DEMO_NOTICE,
        )

    source_block = (
        f"Base the mind map strictly on this document ({req.document_name or 'Document'}):\n"
        f"---\n{req.document_text[:18000]}\n---"
        if req.document_text
        else f"Topic: {req.topic}"
    )
    prompt = (
        f"Create a clear, hierarchical 3-level study mind map.\n{source_block}\n\n"
        'Return ONLY valid JSON with this exact structure: '
        '{"title": "...", "root": {"id": "root", "label": "...", "summary": "...", "children": ['
        '{"id": "b1", "label": "...", "summary": "...", "children": ['
        '{"id": "b1_1", "label": "...", "summary": "...", "children": []}]}]}}. '
        "Include 3-4 main branches under root, each with 2-3 sub-nodes."
    )

    try:
        raw_text = _invoke_gemini(
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are an expert visual curriculum designer. Return valid JSON only.",
                response_mime_type="application/json",
                temperature=0.45,
            ),
        )
        parsed = _GeneratedMindMapPayload.model_validate(json.loads(raw_text))
        return MindMapGenerateResponse(
            title=parsed.title or f"{subject} Mind Map",
            root=parsed.root,
            mode="live",
            model=settings.gemini_model,
            notice=None,
        )
    except AIServiceError:
        raise
    except (json.JSONDecodeError, ValueError) as exc:
        logger.exception("Invalid JSON from Gemini mind map")
        raise AIServiceError("Gemini returned malformed mind map JSON. Please retry.", status_code=502) from exc


def generate_study_material(req: StudyMaterialRequest) -> StudyMaterialResponse:
    subject = (req.topic or "").strip() or (req.document_name or "Study Material")
    if not req.topic and not req.document_text:
        raise AIServiceError("Please provide a topic or select an uploaded document.", status_code=400)

    type_labels = {
        "concise_notes": "Concise Study Notes",
        "definitions": "Important Definitions",
        "key_points": "Key Points & Takeaways",
        "revision_summary": "Revision Summary",
        "qa_sheet": "Question & Answer Sheet",
        "formula_sheet": "Formula & Quick-Reference Sheet",
        "topic_outline": "Structured Topic Outline",
    }
    label = type_labels.get(req.material_type, "Study Material")

    if not settings.is_gemini_configured:
        return StudyMaterialResponse(
            title=f"{subject} — {label}",
            material_type=req.material_type,
            content=(
                f"# {subject}: {label}\n\n"
                f"**Level:** {req.level} (Demo Mode Preview)\n\n"
                "## Core Overview\n"
                f"- Main concept breakdown for **{subject}**.\n"
                "- Key definitions and structured takeaways.\n\n"
                "Add `GEMINI_API_KEY` in `backend/.env` for live Gemini-generated study materials."
            ),
            mode="demo",
            model=settings.gemini_model,
            notice=DEMO_NOTICE,
        )

    source_block = (
        f"Base the material strictly on this uploaded document ({req.document_name or 'Document'}). "
        "If any detail is not in the document, note that clearly.\n"
        f"---\n{req.document_text[:20000]}\n---"
        if req.document_text
        else f"Topic: {req.topic}"
    )

    prompt = (
        f"Generate {label} at {req.level} level.\n"
        f"{source_block}\n\n"
        "Format cleanly in Markdown with headings, bullet points, and bold key terms."
    )

    text = _invoke_gemini(
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction="You are Buddy, an expert academic study material author.",
            temperature=0.45,
        ),
    )
    return StudyMaterialResponse(
        title=f"{subject} — {label}",
        material_type=req.material_type,
        content=text,
        mode="live",
        model=settings.gemini_model,
        notice=None,
    )
