import io
from pathlib import Path
import re
import uuid

from docx import Document
from pypdf import PdfReader

from app.config import settings

KNOWN_SKILLS = [
    "React",
    "TypeScript",
    "JavaScript",
    "Tailwind CSS",
    "HTML",
    "CSS",
    "Node.js",
    "Python",
    "FastAPI",
    "Django",
    "Flask",
    "PostgreSQL",
    "SQL",
    "Redis",
    "Docker",
    "GraphQL",
    "REST APIs",
    "Accessibility",
    "Testing",
    "Figma",
    "Design Systems",
    "User Research",
    "Prototyping",
    "Machine Learning",
    "NLP",
    "PyTorch",
    "Pandas",
    "Airflow",
    "Evaluation",
    "Analytics",
    "Data Visualization",
    "Experimentation",
    "Git",
    "AWS",
]


class ResumeUploadError(ValueError):
    def __init__(self, code: str, message: str, status_code: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


def sanitize_untrusted_text(text: str, max_chars: int = 20000) -> str:
    """Strip null bytes and non-printable control chars so resume text is pure data."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_chars]


def _extract_pdf_text(data: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(data))
        parts = [page.extract_text() or "" for page in reader.pages[:15]]
        return sanitize_untrusted_text("\n".join(parts))
    except Exception:
        return ""


def _extract_docx_text(data: bytes) -> str:
    try:
        doc = Document(io.BytesIO(data))
        parts = [p.text for p in doc.paragraphs if p.text.strip()]
        return sanitize_untrusted_text("\n".join(parts))
    except Exception:
        return ""


def extract_skills_from_text(text: str) -> list[str]:
    lower = text.lower()
    matched: list[str] = []
    for skill in KNOWN_SKILLS:
        # Word-boundary friendly check with special chars allowed (e.g., Node.js)
        pattern = r"(?<![a-z0-9])" + re.escape(skill.lower()) + r"(?![a-z0-9])"
        if re.search(pattern, lower):
            matched.append(skill)
    return matched


def validate_and_parse_resume(file_name: str, data: bytes) -> tuple[str, str, str, list[str], str]:
    """
    Validates extension, magic bytes, and <= 5 MB cap.
    Saves file outside public web root using a random UUID name.
    Returns (file_type, stored_file_name, extracted_text, extracted_skills, parsed_summary).
    """
    safe_orig = Path(file_name or "resume.pdf").name
    ext = Path(safe_orig).suffix.lower()

    if ext not in {".pdf", ".docx"}:
        raise ResumeUploadError(
            "INVALID_FILE_TYPE",
            "Only PDF and DOCX resume files are supported.",
            400,
        )

    if len(data) == 0:
        raise ResumeUploadError("EMPTY_FILE", "The uploaded file appears to be empty.", 400)

    if len(data) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ResumeUploadError(
            "FILE_TOO_LARGE",
            "Resume file must be smaller than 5 MB.",
            400,
        )

    # Lightweight magic-byte check to reject spoofed file extensions
    if ext == ".pdf":
        if not data.startswith(b"%PDF"):
            raise ResumeUploadError(
                "INVALID_FILE_CONTENT",
                "The uploaded file does not appear to be a valid PDF document.",
                400,
            )
        file_type = "pdf"
        extracted_text = _extract_pdf_text(data)
    else:
        if not data.startswith(b"PK"):
            raise ResumeUploadError(
                "INVALID_FILE_CONTENT",
                "The uploaded file does not appear to be a valid DOCX document.",
                400,
            )
        file_type = "docx"
        extracted_text = _extract_docx_text(data)

    stored_name = f"{uuid.uuid4().hex}{ext}"
    dest = settings.upload_path / stored_name
    dest.write_bytes(data)

    skills = extract_skills_from_text(f"{safe_orig} {extracted_text}")
    if extracted_text:
        preview = extracted_text[:240].rstrip()
        summary = f"{preview}{'...' if len(extracted_text) > 240 else ''}"
    else:
        summary = (
            f"Resume '{safe_orig}' uploaded and stored safely. No selectable text layer was detected; "
            "you can paste highlights into Resume Analyzer for richer feedback."
        )

    return file_type, stored_name, extracted_text, skills, summary
