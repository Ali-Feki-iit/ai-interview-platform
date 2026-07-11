from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.admin import Admin
from app.models.recruiter import Recruiter
from app.services.security_service import decode_access_token
from app.models.candidate import Candidate


bearer_scheme = HTTPBearer()


def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> Admin:
    token = credentials.credentials
    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if payload.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

    admin = db.query(Admin).filter(Admin.name == payload.get("sub")).first()

    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")

    return admin


def get_current_recruiter(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> Recruiter:
    token = credentials.credentials
    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if payload.get("user_type") != "recruiter":
        raise HTTPException(status_code=403, detail="Recruiter access required")

    recruiter = db.query(Recruiter).filter(
        Recruiter.email == payload.get("sub")
    ).first()

    if not recruiter:
        raise HTTPException(status_code=401, detail="Recruiter not found")

    if not recruiter.is_active:
        raise HTTPException(status_code=403, detail="Recruiter account is disabled")

    return recruiter
def get_current_candidate(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> Candidate:
    token = credentials.credentials
    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if payload.get("user_type") != "candidate":
        raise HTTPException(status_code=403, detail="Candidate access required")

    candidate = db.query(Candidate).filter(
        Candidate.email == payload.get("sub")
    ).first()

    if not candidate:
        raise HTTPException(status_code=401, detail="Candidate not found")

    if not candidate.is_active:
        raise HTTPException(status_code=403, detail="Candidate account is disabled")

    return candidate