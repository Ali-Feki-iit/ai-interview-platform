from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.yolo_routes import router as yolo_router
from app.core.config import settings, validate_settings
from app.database.db import init_db
from app.api.v1.candidate_routes import router as candidate_router
from app.api.v1.cv_routes import router as cv_router
from app.api.v1.subject_routes import router as subject_router
from app.api.v1.matching_routes import router as matching_router
from app.api.v1.question_routes import router as question_router
from app.api.v1.interview_routes import router as interview_router
#from app.api.v1.application_routes import router as application_router
from app.api.v1.session_routes import router as session_router
from app.api.v1.auth_routes import router as auth_router
from app.api.v1.admin_routes import router as admin_router
from app.api.v1.recruiter_routes import router as recruiter_router
from app.api.v1.security_alert_routes import router as security_alert_router


validate_settings()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="AI Interview Platform using Groq API, FastAPI and Computer Vision modules."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/")
def home():
    return {
        "message": "AI Interview Platform Backend Running",
        "version": "1.0.0"
    }


app.include_router(cv_router, prefix="/api/v1")
app.include_router(subject_router, prefix="/api/v1")
app.include_router(matching_router, prefix="/api/v1")
app.include_router(question_router, prefix="/api/v1")
app.include_router(interview_router, prefix="/api/v1")
#app.include_router(application_router, prefix="/api/v1")
app.include_router(session_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(candidate_router, prefix="/api/v1")
app.include_router(recruiter_router, prefix="/api/v1")
app.include_router(security_alert_router, prefix="/api/v1")
app.include_router(yolo_router)