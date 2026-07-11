from pathlib import Path
from uuid import uuid4

import fitz
from docx import Document
from fastapi import HTTPException, UploadFile

from app.core.config import settings


ALLOWED_SUBJECT_EXTENSIONS = {".pdf", ".docx"}


def validate_subject_file(file: UploadFile) -> str:
    filename = file.filename or ""
    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_SUBJECT_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed for internship subjects."
        )

    return extension


def save_subject_file(file: UploadFile, extension: str) -> tuple[Path, str]:
    subjects_dir = settings.UPLOAD_PATH / "subjects"
    subjects_dir.mkdir(parents=True, exist_ok=True)

    saved_filename = f"{uuid4()}{extension}"
    file_path = subjects_dir / saved_filename

    content = file.file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    file_path.write_bytes(content)

    return file_path, saved_filename


def extract_pdf_text(file_path: Path) -> str:
    text_parts = []

    with fitz.open(file_path) as document:
        for page in document:
            text_parts.append(page.get_text())

    return "\n".join(text_parts).strip()


def extract_docx_text(file_path: Path) -> str:
    document = Document(file_path)

    paragraphs = [
        paragraph.text.strip()
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    return "\n".join(paragraphs).strip()


def extract_text_from_subject_file(file: UploadFile) -> tuple[str, str]:
    extension = validate_subject_file(file)
    file_path, saved_filename = save_subject_file(file, extension)

    if extension == ".pdf":
        text = extract_pdf_text(file_path)
    else:
        text = extract_docx_text(file_path)

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Could not extract text from the uploaded subject file."
        )

    return text, saved_filename