from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.interview_routes import router as interview_router
from app.database.db import init_db
from app.core.config import settings, validate_settings

from app.api.v1.cv_routes import router as cv_router
from app.api.v1.subject_routes import router as subject_router
from app.api.v1.matching_routes import router as matching_router
from app.api.v1.question_routes import router as question_router
from app.api.v1.application_routes import router as application_router
from fastapi.middleware.cors import CORSMiddleware


validate_settings()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="AI Interview Platform using Groq API, FastAPI and Computer Vision modules."
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "AI Interview Platform Backend Running",
        "version": "1.0.0"
    }
@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(
    cv_router,
    prefix="/api/v1"
)

app.include_router(
    subject_router,
    prefix="/api/v1"
)

app.include_router(
    matching_router,
    prefix="/api/v1"
)

app.include_router(
    question_router,
    prefix="/api/v1"
)
app.include_router(
    interview_router,
    prefix="/api/v1"
)
app.include_router(
    application_router,
    prefix="/api/v1"
)