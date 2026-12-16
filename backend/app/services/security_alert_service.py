import time

from sqlalchemy.orm import Session

from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession
from app.models.security_alert import SecurityAlert


def serialize_security_alert(alert: SecurityAlert) -> dict:
    return {
        "id": alert.id,
        "session_id": alert.session_id,
        "application_id": alert.application_id,
        "candidate_id": alert.candidate_id,
        "recruiter_id": alert.recruiter_id,
        "alert_type": alert.alert_type,
        "severity": alert.severity,
        "message": alert.message,
        "source": alert.source,
        "extra_data": alert.extra_data,
        "created_at": alert.created_at,
    }


def create_security_alert(
    db: Session,
    session_id: int,
    alert_type: str,
    severity: str,
    message: str,
    source: str = "browser",
    extra_data: dict | None = None
) -> SecurityAlert | None:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id)
        .first()
    )

    if not session:
        return None

    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == session.application_id)
        .first()
    )

    if not application:
        return None

    alert = SecurityAlert(
        session_id=session.id,
        application_id=application.id,
        candidate_id=application.candidate_id,
        recruiter_id=application.recruiter_id,
        alert_type=alert_type,
        severity=severity,
        message=message,
        source=source,
        extra_data=extra_data,
    )

    db.add(alert)
    db.commit()
    db.refresh(alert)

    return alert


def get_session_security_alerts(
    db: Session,
    session_id: int
) -> list[SecurityAlert]:
    return (
        db.query(SecurityAlert)
        .filter(SecurityAlert.session_id == session_id)
        .order_by(SecurityAlert.created_at.asc())
        .all()
    )


def get_application_security_alerts(
    db: Session,
    application_id: int
) -> list[SecurityAlert]:
    return (
        db.query(SecurityAlert)
        .filter(SecurityAlert.application_id == application_id)
        .order_by(SecurityAlert.created_at.asc())
        .all()
    )


def compute_surveillance_summary(alerts: list[SecurityAlert]) -> dict:
    score = 100

    severity_penalties = {
        "low": 3,
        "medium": 8,
        "high": 15,
    }

    high_alerts = 0
    medium_alerts = 0
    low_alerts = 0

    for alert in alerts:
        severity = alert.severity or "low"

        score -= severity_penalties.get(severity, 5)

        if severity == "high":
            high_alerts += 1
        elif severity == "medium":
            medium_alerts += 1
        else:
            low_alerts += 1

    score = max(score, 0)

    if score >= 80:
        level = "Entretien fiable"
    elif score >= 60:
        level = "À vérifier"
    else:
        level = "Suspect"

    return {
        "score": score,
        "level": level,
        "total_alerts": len(alerts),
        "high_alerts": high_alerts,
        "medium_alerts": medium_alerts,
        "low_alerts": low_alerts,
    }


# ============================================================
# TEMPORAL CONFIRMATION (YOLO objects + head-pose gaze)
# ============================================================
#
# analyze-frame / analyze-gaze are called several times per second,
# so a raw detection cannot create a SecurityAlert directly (it would
# create one per frame). An alert is only persisted once a condition
# has been true continuously for at least confirm_seconds. The state
# resets the moment the condition is false on a frame, so a future
# re-occurrence can trigger a new confirmed alert.
#
# All tunable parameters are centralized here.

# --- Head-pose (gaze) thresholds, in degrees -----------------------
#
# Convention (must match the frontend's Euler-angle decomposition,
# see frontend/src/services/headPoseService.ts):
#   - yaw   > 0  => head turned to the candidate's right
#     yaw   < 0  => head turned to the candidate's left
#   - pitch > 0  => head tilted down (looking down, e.g. notes/phone)
#     pitch < 0  => head tilted up (looking up, e.g. thinking)
#
# The downward threshold is intentionally lower (more sensitive) than
# the upward one: looking down at a desk is a stronger, more common
# cheating signal (notes, a second phone) than glancing up, which is
# often just innocuous "thinking" behavior. Yaw is symmetric — there's
# no equivalent reason to treat left/right differently.
#
# Starting values only — expect to recalibrate against real interview
# footage (lighting, webcam angle, candidates' natural posture).
GAZE_YAW_THRESHOLD_DEG = 25.0
GAZE_PITCH_DOWN_THRESHOLD_DEG = 15.0
GAZE_PITCH_UP_THRESHOLD_DEG = 20.0

CONFIRMED_ALERT_CONFIG: dict[str, dict] = {
    "phone_detected": {"severity": "high", "confirm_seconds": 2.0},
    "multiple_persons": {"severity": "high", "confirm_seconds": 2.0},
    "laptop_detected": {"severity": "low", "confirm_seconds": 2.0},
    "book_detected": {"severity": "low", "confirm_seconds": 2.0},
    "gaze_away": {"severity": "medium", "confirm_seconds": 2.0},
}

# In-memory state: {(session_id, alert_type): {"first_seen_at": float, "confirmed": bool}}
# Reset when the process restarts; acceptable for a single-worker dev/interview server.
_confirmed_alert_state: dict[tuple[int, str], dict] = {}


def is_looking_away(
    yaw: float,
    pitch: float,
    yaw_threshold: float = GAZE_YAW_THRESHOLD_DEG,
    pitch_down_threshold: float = GAZE_PITCH_DOWN_THRESHOLD_DEG,
    pitch_up_threshold: float = GAZE_PITCH_UP_THRESHOLD_DEG,
) -> bool:
    """
    Pure threshold check (no DB, no temporal state) so it stays
    trivially unit-testable. See the module comment above for the
    yaw/pitch sign convention and the reasoning behind asymmetric
    pitch thresholds.
    """
    if abs(yaw) > yaw_threshold:
        return True

    if pitch > 0 and pitch > pitch_down_threshold:
        return True

    if pitch < 0 and abs(pitch) > pitch_up_threshold:
        return True

    return False


def evaluate_confirmed_alert(
    db: Session,
    session_id: int,
    alert_type: str,
    detected: bool,
    message: str,
    extra_data: dict | None = None,
    source: str = "yolo",
) -> SecurityAlert | None:
    config = CONFIRMED_ALERT_CONFIG.get(alert_type)

    if config is None:
        return None

    state_key = (session_id, alert_type)

    if not detected:
        _confirmed_alert_state.pop(state_key, None)
        return None

    state = _confirmed_alert_state.get(state_key)
    now = time.monotonic()

    if state is None:
        _confirmed_alert_state[state_key] = {
            "first_seen_at": now,
            "confirmed": False,
        }
        return None

    if state["confirmed"]:
        return None

    if now - state["first_seen_at"] < config["confirm_seconds"]:
        return None

    state["confirmed"] = True

    return create_security_alert(
        db=db,
        session_id=session_id,
        alert_type=alert_type,
        severity=config["severity"],
        message=message,
        source=source,
        extra_data=extra_data,
    )