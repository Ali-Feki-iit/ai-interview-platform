from sqlalchemy.orm import Session

from app.models.interview_application import InterviewApplication


def save_interview_application(
    db: Session,
    cv_filename: str,
    subject_filename: str,
    cv_analysis: dict,
    subject_analysis: dict,
    matching: dict,
    questions: dict,
    report: dict
) -> InterviewApplication:
    application = InterviewApplication(
        cv_filename=cv_filename,
        subject_filename=subject_filename,

        candidate_name=cv_analysis.get("candidate_name"),
        candidate_email=cv_analysis.get("email"),

        subject_title=subject_analysis.get("subject_title"),

        match_score=matching.get("match_score"),
        compatibility_level=matching.get("compatibility_level"),

        cv_analysis=cv_analysis,
        subject_analysis=subject_analysis,
        matching=matching,
        questions=questions,
        report=report
    )

    db.add(application)
    db.commit()
    db.refresh(application)

    return application


def get_all_applications(db: Session):
    return (
        db.query(InterviewApplication)
        .order_by(InterviewApplication.created_at.desc())
        .all()
    )


def get_application_by_id(db: Session, application_id: int):
    return (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == application_id)
        .first()
    )