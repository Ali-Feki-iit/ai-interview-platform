from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.admin import Admin
from app.models.recruiter import Recruiter
from app.models.candidate import Candidate
from app.services.security_service import verify_password, create_access_token


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


class LoginRequest(BaseModel):
    account_type: str
    identifier: str
    password: str


@router.post("/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    account_type = request.account_type.lower()

    if account_type == "admin":
        admin = db.query(Admin).filter(Admin.name == request.identifier).first()

        if not admin or not verify_password(request.password, admin.password_hash):
            raise HTTPException(
                status_code=401,
                detail="Invalid admin credentials"
            )

        token = create_access_token({
            "sub": admin.name,
            "user_type": "admin"
        })

        return {
            "status": "success",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "type": "admin",
                "name": admin.name
            }
        }

    if account_type == "recruiter":
        recruiter = (
            db.query(Recruiter)
            .filter(Recruiter.email == request.identifier)
            .first()
        )

        if not recruiter or not verify_password(request.password, recruiter.password_hash):
            raise HTTPException(
                status_code=401,
                detail="Invalid recruiter credentials"
            )

        if not recruiter.is_active:
            raise HTTPException(
                status_code=403,
                detail="Recruiter account is disabled"
            )

        token = create_access_token({
            "sub": recruiter.email,
            "user_type": "recruiter"
        })

        return {
            "status": "success",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "type": "recruiter",
                "id": recruiter.id,
                "full_name": recruiter.full_name,
                "email": recruiter.email,
                "company": recruiter.company
            }
        }

    if account_type == "candidate":
        candidate = (
            db.query(Candidate)
            .filter(Candidate.email == request.identifier)
            .first()
        )

        if not candidate or not verify_password(request.password, candidate.password_hash):
            raise HTTPException(
                status_code=401,
                detail="Invalid candidate credentials"
            )

        if not candidate.is_active:
            raise HTTPException(
                status_code=403,
                detail="Candidate account is disabled"
            )

        token = create_access_token({
            "sub": candidate.email,
            "user_type": "candidate"
        })

        return {
            "status": "success",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "type": "candidate",
                "id": candidate.id,
                "full_name": candidate.full_name,
                "email": candidate.email,
                "phone": candidate.phone
            }
        }

    raise HTTPException(
        status_code=400,
        detail="Invalid account type. Use admin, recruiter or candidate."
    )