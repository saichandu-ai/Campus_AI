import io
from pathlib import Path
from fastapi import UploadFile
from pypdf import PdfReader
from docx import Document

from app.models.schemas import DocumentExtractResponse

MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_EXTRACTED_CHARS = 24000
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".docx"}


class DocumentValidationError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


async def extract_document_content(file: UploadFile) -> DocumentExtractResponse:
    filename = (file.filename or "document").strip()
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            "Unsupported file type. Please upload a PDF, TXT, or DOCX file.",
            status_code=400,
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise DocumentValidationError("The uploaded file is empty.", status_code=400)

    if len(raw_bytes) > MAX_FILE_BYTES:
        raise DocumentValidationError(
            "File exceeds the 5 MB size limit. Please upload a smaller document.",
            status_code=413,
        )

    try:
        if ext == ".txt":
            try:
                text = raw_bytes.decode("utf-8")
            except UnicodeDecodeError:
                text = raw_bytes.decode("latin-1", errors="replace")
            file_type = "txt"
        elif ext == ".pdf":
            reader = PdfReader(io.BytesIO(raw_bytes))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n\n".join(p.strip() for p in pages if p.strip())
            file_type = "pdf"
        else:
            doc = Document(io.BytesIO(raw_bytes))
            paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            text = "\n\n".join(paragraphs)
            file_type = "docx"
    except Exception as exc:
        raise DocumentValidationError(
            f"Unable to read {ext.upper()} content. Please ensure the file is not corrupted or password-protected.",
            status_code=422,
        ) from exc

    cleaned = text.strip()
    if not cleaned:
        raise DocumentValidationError(
            "No readable text was found in this document (scanned image PDFs are not supported without OCR).",
            status_code=422,
        )

    truncated = cleaned[:MAX_EXTRACTED_CHARS]
    words = len(truncated.split())
    preview = truncated[:280] + ("..." if len(truncated) > 280 else "")

    return DocumentExtractResponse(
        filename=filename,
        file_type=file_type,
        char_count=len(truncated),
        word_count=words,
        extracted_text=truncated,
        preview=preview,
    )
