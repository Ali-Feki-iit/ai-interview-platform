import shutil
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile, HTTPException

from app.core.config import settings


def save_pdf_file(file: UploadFile) -> Path:
    """
    Save an uploaded PDF file securely.

    - Allows only PDF files
    - Generates a unique filename
    - Stores the file inside the uploads folder
    """

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No file name provided."
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    unique_filename = f"{uuid4()}{extension}"
    file_path = settings.UPLOAD_PATH / unique_filename

    settings.UPLOAD_PATH.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return file_path