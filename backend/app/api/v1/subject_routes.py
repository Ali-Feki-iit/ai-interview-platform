from fastapi import APIRouter, UploadFile, File

from app.utils.file_utils import save_pdf_file
from app.services.pdf_service import extract_text_from_pdf
from app.services.subject_service import analyze_subject


router = APIRouter(
    prefix="/subjects",
    tags=["Internship Subject Analysis"]
)


@router.post("/analyze")
async def analyze_internship_subject(
    file: UploadFile = File(...)
):
    file_path = save_pdf_file(file)

    subject_text = extract_text_from_pdf(file_path)

    analysis = analyze_subject(subject_text)

    return {
        "status": "success",
        "filename": file.filename,
        "analysis": analysis
    }