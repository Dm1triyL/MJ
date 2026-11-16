
from fastapi import FastAPI
from app.api.v1.projects import router as projects_router
from app.api.v1.issues import router as issues_router
from app.api.v1.sprints import router as sprints_router
from app.api.v1.comments import router as comments_router
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import analytics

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


app.include_router(
    projects_router,
    prefix="/api/v1",
)

app.include_router(
    issues_router,
    prefix="/api/v1",
)

app.include_router(
    sprints_router,
    prefix="/api/v1",
)

app.include_router(
    comments_router,
    prefix="/api/v1",
)

app.include_router(
    analytics.router, 
    prefix="/api/v1"
)

@app.get("/")
def root():
    return {"message": "Personal Jira API is running"}


@app.get("/api/v1/health")
def health_check():
    return {
        "status": "ok",
        "application": "Personal Jira",
    }
