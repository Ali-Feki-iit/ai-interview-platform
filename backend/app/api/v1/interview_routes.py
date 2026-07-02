from fastapi import APIRouter, UploadFile, File

from app.utils.file_utils import save_pdf_file
from app.services.pdf_service import extract_text_from_pdf
from app.services.cv_service import analyze_cv
from app.services.subject_service import analyze_subject
from app.services.matching_service import match_cv_subject
from app.services.question_service import generate_questions
from app.services.report_service import generate_recruiter_report


router = APIRouter(
    prefix="/interview",
    tags=["Interview Preparation"]
)


@router.post("/prepare")
async def prepare_interview(
    cv_file: UploadFile = File(...),
    subject_file: UploadFile = File(...)
):
    cv_path = save_pdf_file(cv_file)
    subject_path = save_pdf_file(subject_file)

    cv_text = extract_text_from_pdf(cv_path)
    subject_text = extract_text_from_pdf(subject_path)

    cv_analysis = analyze_cv(cv_text)
    subject_analysis = analyze_subject(subject_text)

    matching = match_cv_subject(
        cv_analysis=cv_analysis,
        subject_analysis=subject_analysis
    )

    questions = generate_questions(
        cv_analysis=cv_analysis,
        subject_analysis=subject_analysis,
        match_result=matching
    )
    report = generate_recruiter_report(
    cv_analysis=cv_analysis,
    subject_analysis=subject_analysis,
    matching=matching,
    questions=questions
)

    return {
        "status": "success",
        "cv_filename": cv_file.filename,
        "subject_filename": subject_file.filename,
        "cv_analysis": cv_analysis,
        "subject_analysis": subject_analysis,
        "matching": matching,
        "questions": questions,
        "report": report
    }