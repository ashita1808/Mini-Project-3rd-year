"""
main.py - FastAPI application entry point for CareBridge AI.

CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings
from app.database import engine, get_db, init_db
from app.routes import auth, patients, checkins, hospital, predictions, reminders
from app.schemas import HealthResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan context manager.
    Safely creates and verifies database tables on startup.
    """
    init_db()
    yield


# Initialize FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "**CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent**\n\n"
        "Full-stack REST API supporting patient self-check-ins, clinical symptom rules triage, "
        "hospital staff review workflows, and Random Forest readmission model interface."
    ),
    version="0.3.0",
    lifespan=lifespan,
)

# Configure CORS for Frontend Vite client
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS or ["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------------------------------------------------
# Diagnostic & Health Check Endpoints
# -----------------------------------------------------------------------------

@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["Diagnostics"],
    summary="API Health Status",
)
def read_health():
    """Returns application health and database engine dialect."""
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "version": "0.3.0",
        "database": engine.dialect.name,
    }


@app.get(
    "/",
    tags=["Diagnostics"],
    summary="Root Welcome Endpoint",
)
def read_root():
    """Returns project overview and link to documentation."""
    return {
        "project": "CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent",
        "message": "Welcome to CareBridge AI API. Access interactive documentation at /docs.",
        "version": "0.3.0",
        "docs_url": "/docs",
        "frontend_url": "http://localhost:5173",
    }


@app.get(
    "/db-health",
    tags=["Diagnostics"],
    summary="Database Connectivity Verification",
)
def read_db_health(db: Session = Depends(get_db)):
    """Verifies live SQLite connection."""
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "healthy",
            "database": engine.dialect.name,
            "message": "Database connection verified successfully.",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failure: {str(exc)}",
        )


# -----------------------------------------------------------------------------
# Register Feature API Routers
# -----------------------------------------------------------------------------

app.include_router(auth.router)
app.include_router(patients.router)
app.include_router(checkins.router)
app.include_router(hospital.router)
app.include_router(predictions.router)
app.include_router(reminders.router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
