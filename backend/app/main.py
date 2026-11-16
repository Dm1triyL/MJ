
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1 import analytics
from app.api.v1.auth import router as auth_router
from app.api.v1.comments import router as comments_router
from app.api.v1.issues import router as issues_router
from app.api.v1.projects import router as projects_router
from app.api.v1.sprints import router as sprints_router
from app.api.v1.users import router as users_router
from app.core.database import engine
from app.core.security import get_password_hash
from app.models.user import User

app = FastAPI(
    title="Personal Jira API",
    description="API for personal project management",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def seed_default_user() -> None:
    with Session(engine) as db:
        if db.query(User).filter(User.username == "demo").first() is None:
            demo_user = User(
                username="demo",
                email="demo@personal-jira.local",
                full_name="Demo User",
                password_hash=get_password_hash("password123"),
                is_active=True,
            )
            db.add(demo_user)

        if db.query(User).filter(User.username == "local_user").first() is None:
            local_user = User(
                username="local_user",
                email="local_user@personal-jira.local",
                full_name="Local User",
                password_hash=get_password_hash("password123"),
                is_active=True,
            )
            db.add(local_user)

        db.commit()


app.include_router(auth_router, prefix="/api/v1")
app.include_router(projects_router, prefix="/api/v1")
app.include_router(issues_router, prefix="/api/v1")
app.include_router(sprints_router, prefix="/api/v1")
app.include_router(comments_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(analytics.router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": "Personal Jira API is running"}


@app.get("/api/v1/health")
def health_check():
    return {
        "status": "ok",
        "application": "Personal Jira",
    }
