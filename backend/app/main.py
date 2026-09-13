from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.api.routes import schedules, extraction, reports, progress, analytics
from app.db.database import engine, Base

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="InfraBridge API",
    description="Backend for InfraBridge Project - Universal Baseline Schedule",
    version="1.0.0"
)

# Allow CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, change to specific frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(schedules.router, prefix="/api/projects", tags=["Schedules"])
app.include_router(extraction.router, prefix="/api/extraction", tags=["AI Extraction"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(progress.router, prefix="/api/projects", tags=["Progress Update"])
app.include_router(analytics.router, prefix="/api", tags=["Analytics"])

@app.get("/")
def read_root():
    return {"message": "Welcome to InfraBridge API"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

