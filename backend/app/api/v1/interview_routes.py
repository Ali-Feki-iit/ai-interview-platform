from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.utils.file_utils import save_pdf_file
from app.services.pdf_service import extract_text_from_pdf
from app.services.cv_service import analyze_cv
from app.services.subject_service import analyze_subject
from app.services.matching_service import match_cv_subject
from app.services.question_service import generate_questions
from app.services.report_service import generate_recruiter_report
from app.services.application_service import save_interview_application
from app.services.document_type_service import classify_document_type


router = APIRouter(
    prefix="/interview",
    tags=["Interview Preparation"]
)


@router.post("/prepare")
async def prepare_interview(
    cv_file: UploadFile = File(...),
    subject_file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    try:
        cv_path = save_pdf_file(cv_file)
        subject_path = save_pdf_file(subject_file)

        cv_text = extract_text_from_pdf(cv_path)
        subject_text = extract_text_from_pdf(subject_path)

        if not cv_text or len(cv_text.strip()) < 50:
            raise HTTPException(
                status_code=400,
                detail="Le texte extrait du CV est vide ou insuffisant."
            )

        if not subject_text or len(subject_text.strip()) < 50:
            raise HTTPException(
                status_code=400,
                detail="Le texte extrait du sujet est vide ou insuffisant."
            )

        # Vérification intelligente du type des documents
        cv_document_type = classify_document_type(cv_text)
        subject_document_type = classify_document_type(subject_text)

        if cv_document_type.get("document_type") != "cv":
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Le fichier inséré dans le champ CV ne semble pas être un CV.",
                    "detected_type": cv_document_type.get("document_type"),
                    "confidence": cv_document_type.get("confidence"),
                    "reason": cv_document_type.get("reason")
                }
            )

        if subject_document_type.get("document_type") != "internship_subject":
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Le fichier inséré dans le champ Sujet ne semble pas être un sujet de stage.",
                    "detected_type": subject_document_type.get("document_type"),
                    "confidence": subject_document_type.get("confidence"),
                    "reason": subject_document_type.get("reason")
                }
            )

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

        saved_application = save_interview_application(
            db=db,
            cv_filename=cv_file.filename,
            subject_filename=subject_file.filename,
            cv_analysis=cv_analysis,
            subject_analysis=subject_analysis,
            matching=matching,
            questions=questions,
            report=report
        )

        return {
            "status": "success",
            "application_id": saved_application.id,
            "cv_filename": cv_file.filename,
            "subject_filename": subject_file.filename,
            "cv_analysis": cv_analysis,
            "subject_analysis": subject_analysis,
            "matching": matching,
            "questions": questions,
            "report": report
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Erreur pendant la préparation de l'entretien : {str(e)}"
        )