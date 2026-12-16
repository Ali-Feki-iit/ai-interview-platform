
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
)

from pydantic import BaseModel
from sqlalchemy.orm import Session

import cv2
import numpy as np

from app.database.db import get_db

from app.models.candidate import Candidate
from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession

from app.services.auth_dependency import get_current_candidate

from app.services.session_service import (
    start_interview_session,
    get_current_question,
    save_candidate_answer,
    get_session_answers,
    get_interview_result,
)

from app.services.yolo_service import yolo_service
from app.services.security_alert_service import evaluate_confirmed_alert, is_looking_away


# ============================================================
# ROUTER
# ============================================================

router = APIRouter(
    prefix="/sessions",
    tags=["Interview Sessions"]
)


# ============================================================
# CONFIGURATION
# ============================================================

MATCHING_THRESHOLD = 60


# ============================================================
# REQUEST MODELS
# ============================================================

class AnswerRequest(BaseModel):
    answer_text: str


class GazeSignalRequest(BaseModel):
    yaw: float
    pitch: float


# ============================================================
# UTILS
# ============================================================

def has_questions(questions) -> bool:

    if not questions:
        return False

    if isinstance(questions, list):
        return len(questions) > 0

    if isinstance(questions, dict):
        return len(questions.keys()) > 0

    return False


def get_candidate_session(
    db: Session,
    session_id: int,
    current_candidate: Candidate
) -> InterviewSession:

    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id
        )
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    application = (
        db.query(InterviewApplication)
        .filter(
            InterviewApplication.id
            == session.application_id
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    if application.candidate_id != current_candidate.id:
        raise HTTPException(
            status_code=403,
            detail=(
                "You are not allowed to access "
                "this interview session"
            )
        )

    return session


# ============================================================
# START INTERVIEW SESSION
# ============================================================

@router.post("/start/{application_id}")
def start_session(
    application_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    )
):

    application = (
        db.query(InterviewApplication)
        .filter(
            InterviewApplication.id
            == application_id
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    if application.candidate_id != current_candidate.id:
        raise HTTPException(
            status_code=403,
            detail=(
                "You are not allowed to "
                "start this interview"
            )
        )

    if application.mode not in [
        "official",
        "training"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid application mode"
        )

    if not has_questions(
        application.questions
    ):
        raise HTTPException(
            status_code=403,
            detail=(
                "Interview cannot start because "
                "no questions were generated"
            )
        )

    if application.mode == "official":

        if (
            application.match_score is None
            or application.match_score
            < MATCHING_THRESHOLD
        ):
            raise HTTPException(
                status_code=403,
                detail=(
                    "Interview not allowed because "
                    "matching score is below the "
                    "required threshold"
                )
            )

    session = start_interview_session(
        db,
        application_id
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    return {
        "status": "success",
        "message": (
            "Interview session started successfully"
        ),
        "session_id": session.id,
        "application_id": session.application_id,
        "session_status": session.status,
        "current_question_index": (
            session.current_question_index
        ),
        "mode": application.mode,
        "match_score": application.match_score,
    }


# ============================================================
# CURRENT QUESTION
# ============================================================

@router.get(
    "/{session_id}/current-question"
)
def current_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    )
):

    get_candidate_session(
        db,
        session_id,
        current_candidate
    )

    question = get_current_question(
        db,
        session_id
    )

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    return {
        "status": "success",
        "data": question,
    }


# ============================================================
# SUBMIT ANSWER
# ============================================================

@router.post(
    "/{session_id}/answer"
)
def submit_answer(
    session_id: int,
    request: AnswerRequest,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    )
):

    get_candidate_session(
        db,
        session_id,
        current_candidate
    )

    if not request.answer_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Answer text cannot be empty"
        )

    result = save_candidate_answer(
        db=db,
        session_id=session_id,
        answer_text=request.answer_text
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "status": "success",
        "data": result,
    }


# ============================================================
# LIST ANSWERS
# ============================================================

@router.get(
    "/{session_id}/answers"
)
def list_answers(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    )
):

    get_candidate_session(
        db,
        session_id,
        current_candidate
    )

    answers = get_session_answers(
        db,
        session_id
    )

    return {
        "status": "success",
        "count": len(answers),
        "answers": [
            {
                "id": answer.id,
                "question_index": (
                    answer.question_index
                ),
                "question_text": (
                    answer.question_text
                ),
                "answer_text": (
                    answer.answer_text
                ),
                "created_at": (
                    answer.created_at
                ),
            }
            for answer in answers
        ],
    }


# ============================================================
# SESSION RESULT
# ============================================================

@router.get(
    "/{session_id}/result"
)
def session_result(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    )
):

    get_candidate_session(
        db,
        session_id,
        current_candidate
    )

    result = get_interview_result(
        db,
        session_id
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Session result not found"
        )

    return {
        "status": "success",
        "data": result
    }


# ============================================================
# YOLO FRAME ANALYSIS
# ============================================================

@router.post(
    "/{session_id}/analyze-frame"
)
async def analyze_frame(
    session_id: int,
    frame: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    ),
):

    # --------------------------------------------------------
    # Vérifier l'accès à la session
    # --------------------------------------------------------

    session = get_candidate_session(
        db=db,
        session_id=session_id,
        current_candidate=current_candidate,
    )

    # --------------------------------------------------------
    # Vérifier le type du fichier
    # --------------------------------------------------------

    if not frame.content_type:
        raise HTTPException(
            status_code=400,
            detail="Frame type is missing"
        )

    allowed_types = {
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
    }

    if frame.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid image type. "
                "Use JPEG, PNG or WEBP."
            )
        )

    # --------------------------------------------------------
    # Lire la frame
    # --------------------------------------------------------

    image_bytes = await frame.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Frame is empty"
        )

    # --------------------------------------------------------
    # Convertir en NumPy
    # --------------------------------------------------------

    image_array = np.frombuffer(
        image_bytes,
        dtype=np.uint8
    )

    # --------------------------------------------------------
    # Décoder avec OpenCV
    # --------------------------------------------------------

    image = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR
    )

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Unable to decode image"
        )

    # --------------------------------------------------------
    # YOLO DETECTION
    # --------------------------------------------------------

    try:

        detections = yolo_service.detect(
            image=image,
            confidence=0.30
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=(
                "YOLO detection failed: "
                f"{str(exc)}"
            )
        )

    # --------------------------------------------------------
    # STATISTIQUES SIMPLES
    # --------------------------------------------------------

    persons = [
        d for d in detections
        if d["class_name"] == "person"
    ]

    phones = [
        d for d in detections
        if d["class_name"] == "phone"
    ]

    laptops = [
        d for d in detections
        if d["class_name"] == "laptop"
    ]

    books = [
        d for d in detections
        if d["class_name"] == "book"
    ]

    # --------------------------------------------------------
    # SURVEILLANCE : CONFIRMATION TEMPORELLE + ALERTES
    # --------------------------------------------------------

    detection_timestamp = datetime.now(timezone.utc).isoformat()

    def best_confidence(items: list[dict]) -> float | None:
        if not items:
            return None
        return max(item["confidence"] for item in items)

    evaluate_confirmed_alert(
        db=db,
        session_id=session.id,
        alert_type="phone_detected",
        detected=len(phones) > 0,
        message="Un téléphone a été détecté pendant l'entretien.",
        extra_data={
            "confidence": best_confidence(phones),
            "detections_count": len(phones),
            "timestamp": detection_timestamp,
        },
    )

    evaluate_confirmed_alert(
        db=db,
        session_id=session.id,
        alert_type="multiple_persons",
        detected=len(persons) > 1,
        message=(
            "Plusieurs personnes ont été détectées "
            "dans le champ de la caméra."
        ),
        extra_data={
            "confidence": best_confidence(persons),
            "detections_count": len(persons),
            "persons_count": len(persons),
            "timestamp": detection_timestamp,
        },
    )

    evaluate_confirmed_alert(
        db=db,
        session_id=session.id,
        alert_type="laptop_detected",
        detected=len(laptops) > 0,
        message="Un ordinateur portable a été détecté.",
        extra_data={
            "confidence": best_confidence(laptops),
            "detections_count": len(laptops),
            "timestamp": detection_timestamp,
        },
    )

    evaluate_confirmed_alert(
        db=db,
        session_id=session.id,
        alert_type="book_detected",
        detected=len(books) > 0,
        message="Un livre a été détecté.",
        extra_data={
            "confidence": best_confidence(books),
            "detections_count": len(books),
            "timestamp": detection_timestamp,
        },
    )

    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return {
        "status": "success",

        "session_id": session.id,

        "detections": detections,

        "summary": {
            "persons": len(persons),
            "phones": len(phones),
            "laptops": len(laptops),
            "books": len(books),
        },

        "alerts": {
            "phone_detected": len(phones) > 0,
            "multiple_persons": len(persons) > 1,
            "laptop_detected": len(laptops) > 0,
            "book_detected": len(books) > 0,
        },
    }


# ============================================================
# GAZE (HEAD-POSE) ANALYSIS
# ============================================================
#
# Head-pose inference (MediaPipe FaceLandmarker) runs client-side —
# see frontend/src/services/headPoseService.ts — so the browser only
# ever sends the two resulting numbers here. This keeps the existing
# server-side YOLO pipeline untouched and avoids adding a second
# per-frame model on the backend.

@router.post(
    "/{session_id}/analyze-gaze"
)
def analyze_gaze(
    session_id: int,
    request: GazeSignalRequest,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(
        get_current_candidate
    ),
):

    session = get_candidate_session(
        db=db,
        session_id=session_id,
        current_candidate=current_candidate,
    )

    looking_away = is_looking_away(
        yaw=request.yaw,
        pitch=request.pitch,
    )

    evaluate_confirmed_alert(
        db=db,
        session_id=session.id,
        alert_type="gaze_away",
        detected=looking_away,
        message=(
            "Le candidat a regardé en dehors de la caméra "
            "de manière prolongée."
        ),
        extra_data={
            "yaw": request.yaw,
            "pitch": request.pitch,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
        source="computer_vision",
    )

    return {
        "status": "success",

        "session_id": session.id,

        "yaw": request.yaw,
        "pitch": request.pitch,

        "alerts": {
            "gaze_away": looking_away,
        },
    }
