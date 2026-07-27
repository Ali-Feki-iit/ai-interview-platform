from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from groq import RateLimitError

from app.database.db import get_db

from app.models.candidate import Candidate
from app.models.interview_application import InterviewApplication

from app.services.auth_dependency import get_current_candidate
from app.services.file_text_service import extract_text_from_subject_file
from app.services.cv_service import analyze_cv
from app.services.subject_service import analyze_subject
from app.services.matching_service import match_cv_subject
from app.services.question_service import generate_questions
from app.services.report_service import generate_recruiter_report
from app.services.document_type_service import classify_document_type


router = APIRouter(
    prefix="/interview",
    tags=["Interview Preparation"]
)


def extract_match_score(matching: dict) -> int:
    score = (
        matching.get("score")
        or matching.get("match_score")
        or matching.get("matching_score")
        or matching.get("compatibility_score")
        or 0
    )

    if isinstance(score, str):
        score = score.replace("%", "").strip()

    try:
        return int(float(score))
    except (TypeError, ValueError):
        return 0


@router.post("/prepare")
async def prepare_interview(
    cv_file: UploadFile = File(...),
    subject_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    try:
        # 1. Extraire le texte du CV et du sujet personnel
        cv_text, saved_cv_filename = extract_text_from_subject_file(cv_file)
        subject_text, saved_subject_filename = extract_text_from_subject_file(subject_file)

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

        # 2. Vérifier que les documents sont dans les bons champs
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

        # 3. Analyse CV + sujet
        cv_analysis = analyze_cv(cv_text)
        subject_analysis = analyze_subject(subject_text)

        # 4. Matching
        matching = match_cv_subject(
            cv_analysis=cv_analysis,
            subject_analysis=subject_analysis
        )

        match_score = extract_match_score(matching)

        # 5. Générer les questions
        try:
            questions = generate_questions(
                cv_analysis=cv_analysis,
                subject_analysis=subject_analysis,
                match_result=matching
            )
        except RateLimitError:
            questions = {}
            raise HTTPException(
                status_code=429,
                detail="Limite Groq atteinte pendant la génération des questions. Réessayez dans quelques secondes."
            )

        # 6. Générer un rapport d’entraînement
        try:
            report = generate_recruiter_report(
                cv_analysis=cv_analysis,
                subject_analysis=subject_analysis,
                matching=matching,
                questions=questions
            )
        except RateLimitError:
            report = {
                "status": "partial_training_report",
                "message": "Le rapport complet n’a pas pu être généré à cause de la limite Groq.",
                "recommendation": "Vous pouvez continuer l’entretien d’entraînement et régénérer le rapport plus tard.",
                "matching_summary": matching
            }

        # 7. Sauvegarder comme entraînement privé
        subject_title = (
            subject_analysis.get("title")
            or subject_analysis.get("titre")
            or subject_file.filename
            or "Sujet d'entraînement"
        )

        application = InterviewApplication(
            candidate_id=current_candidate.id,
            recruiter_id=None,
            subject_id=None,
            mode="training",

            cv_filename=saved_cv_filename,
            subject_filename=saved_subject_filename,

            candidate_name=current_candidate.full_name,
            candidate_email=current_candidate.email,

            subject_title=subject_title,

            match_score=match_score,
            compatibility_level=(
                matching.get("compatibility_level")
                or matching.get("niveau_compatibilite")
            ),

            cv_analysis=cv_analysis,
            subject_analysis=subject_analysis,
            matching=matching,
            questions=questions,
            report=report
        )

        db.add(application)
        db.commit()
        db.refresh(application)

        return {
            "status": "success",
            "message": "Training interview prepared successfully",
            "application_id": application.id,
            "mode": application.mode,
            "interview_allowed": True,
            "match_score": match_score,
            "cv_filename": cv_file.filename,
            "subject_filename": subject_file.filename,
            "candidate": {
                "id": current_candidate.id,
                "full_name": current_candidate.full_name,
                "email": current_candidate.email
            },
            "subject": {
                "title": subject_title
            },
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
            detail=f"Erreur pendant la préparation de l'entretien d'entraînement : {str(e)}"
        )