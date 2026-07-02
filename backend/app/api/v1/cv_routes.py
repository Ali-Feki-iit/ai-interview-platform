from fastapi import APIRouter, UploadFile, File

from app.utils.file_utils import save_pdf_file
from app.services.pdf_service import extract_text_from_pdf
from app.services.cv_service import analyze_cv


router = APIRouter(
    prefix="/cv",
    tags=["CV Analysis"]
)


@router.post("/analyze")
async def analyze_candidate_cv(
    file: UploadFile = File(...)
):
    file_path = save_pdf_file(file)

    cv_text = extract_text_from_pdf(file_path)

    analysis = analyze_cv(cv_text)

    return {
        "status": "success",
        "filename": file.filename,
        "analysis": analysis
    }