"""
main.py - Entry point for the CareBridge AI Backend API.

CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent.
Provides core REST endpoints for Users, Mobile Check-ins, Health checks, and LAN discovery.
"""

import hashlib
import os
import secrets
import socket
from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import text

from database import engine, get_db, init_db
from models import User, CheckIn, RiskLevel
from schemas import (
    RootResponse,
    HealthResponse,
    DBHealthResponse,
    NetworkInfoResponse,
    UserCreate,
    UserResponse,
    CheckInCreate,
    CheckInResponse,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan context manager.
    Safely creates database tables on startup.
    """
    init_db()
    yield


# Initialize FastAPI application
app = FastAPI(
    title=os.getenv("APP_NAME", "CareBridge AI Backend"),
    description=(
        "CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent.\n\n"
        "Provides REST endpoints for mobile Android app, browser client, patient check-ins, "
        "risk triage, and user management."
    ),
    version="0.2.0",
    lifespan=lifespan,
)

# Enable CORS for mobile Android app, local emulator, and web apps
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

# Mount static folder for web / PWA assets
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


# -----------------------------------------------------------------------------
# Helper Utilities
# -----------------------------------------------------------------------------

def hash_password(password: str) -> str:
    """
    Hashes a password using PBKDF2-HMAC-SHA256 from Python standard library.
    """
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        100000,
    )
    return f"{salt}:{key.hex()}"


def evaluate_readmission_risk(
    pain_level: int,
    medications_taken: bool,
    fever: bool,
    shortness_of_breath: bool,
    swelling: bool,
) -> tuple[RiskLevel, str]:
    """
    Lightweight clinical triage heuristic for post-discharge monitoring.
    """
    if shortness_of_breath or (fever and swelling) or pain_level >= 8 or (not medications_taken and pain_level >= 7):
        return (
            RiskLevel.HIGH,
            "CRITICAL: High readmission risk indicators detected. Immediate clinical review and follow-up recommended.",
        )
    if pain_level >= 5 or fever or swelling or not medications_taken:
        return (
            RiskLevel.MODERATE,
            "ATTENTION: Moderate symptoms flagged. Nurse follow-up recommended within 24 hours. Ensure medication adherence.",
        )
    return (
        RiskLevel.LOW,
        "STABLE: Recovery is progressing normally. Continue prescribed care plan and stay hydrated.",
    )


# -----------------------------------------------------------------------------
# Core Diagnostic & Discovery Endpoints
# -----------------------------------------------------------------------------

@app.get(
    "/",
    response_model=RootResponse,
    tags=["General"],
    summary="Root Welcome Endpoint",
)
def read_root():
    """Returns project overview and API status."""
    return {
        "project": "CareBridge AI: Automated Post-Discharge Patient Monitoring & Readmission Prevention Voice Agent",
        "message": "Welcome to CareBridge AI API. Access interactive documentation at /docs.",
        "version": "0.2.0",
        "docs_url": "/docs",
    }


@app.get("/frontend", include_in_schema=False)
def serve_frontend():
    """Serves the browser-based frontend / PWA for CareBridge AI."""
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["Health"],
    summary="API Health Status",
)
def read_health():
    """Returns the current health status of the backend application."""
    return {
        "status": "healthy",
        "app_name": os.getenv("APP_NAME", "CareBridge AI"),
        "version": "0.2.0",
    }


@app.get(
    "/db-health",
    response_model=DBHealthResponse,
    tags=["Health"],
    summary="Database Connectivity Health Status",
)
def read_db_health(db: Session = Depends(get_db)):
    """Checks whether the SQLite database connection is operational."""
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "healthy",
            "database": engine.dialect.name,
            "message": "Database connection established and verified successfully.",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection check failed: {str(exc)}",
        )


@app.get(
    "/network-info",
    response_model=NetworkInfoResponse,
    tags=["Health"],
    summary="Get server local network IP addresses for Android connectivity",
)
def get_network_info():
    """
    Helps mobile app developers find the exact IP address to enter
    into their Android device or emulator.
    """
    port = int(os.getenv("PORT", "8000"))
    ips: List[str] = []
    detected_ip = "127.0.0.1"

    try:
        # Strategy: connect dummy socket to identify default route IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.1)
        s.connect(("8.8.8.8", 80))
        detected_ip = s.getsockname()[0]
        s.close()
        ips.append(detected_ip)
    except Exception:
        pass

    try:
        hostname = socket.gethostname()
        for ip in socket.gethostbyname_ex(hostname)[2]:
            if not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except Exception:
        pass

    if not ips:
        ips.append("127.0.0.1")

    return {
        "detected_ip": detected_ip,
        "port": port,
        "android_emulator_url": f"http://10.0.2.2:{port}",
        "physical_device_url": f"http://{detected_ip}:{port}",
        "all_ips": ips,
    }


# -----------------------------------------------------------------------------
# User Endpoints (Patients & Hospital Staff)
# -----------------------------------------------------------------------------

@app.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Users"],
    summary="Create a new user (Patient or Hospital Staff)",
)
def create_user(user_in: UserCreate, db: Session = Depends(get_db)):
    """Creates a new patient or staff user. Passwords are safe-hashed."""
    existing_user = db.query(User).filter(User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User with email '{user_in.email}' already exists.",
        )

    hashed_pwd = hash_password(user_in.password)
    db_user = User(
        name=user_in.name,
        email=user_in.email,
        hashed_password=hashed_pwd,
        role=user_in.role,
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@app.get(
    "/users",
    response_model=List[UserResponse],
    tags=["Users"],
    summary="List all users",
)
def list_users(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """Retrieves users with pagination."""
    return db.query(User).offset(skip).limit(limit).all()


@app.get(
    "/users/{user_id}",
    response_model=UserResponse,
    tags=["Users"],
    summary="Get user by ID",
)
def get_user_by_id(user_id: int, db: Session = Depends(get_db)):
    """Fetches a specific user by their database ID."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} not found.",
        )
    return user


# -----------------------------------------------------------------------------
# Post-Discharge Monitoring & Voice Agent Check-Ins
# -----------------------------------------------------------------------------

@app.post(
    "/check-ins",
    response_model=CheckInResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Monitoring"],
    summary="Submit a patient post-discharge check-in",
)
def create_check_in(check_in: CheckInCreate, db: Session = Depends(get_db)):
    """
    Records a post-discharge health check-in submitted by the patient
    or captured via the CareBridge voice assistant. Automatically assesses
    readmission risk and provides AI clinical recommendations.
    """
    assessed_risk, recommendation = evaluate_readmission_risk(
        pain_level=check_in.pain_level,
        medications_taken=check_in.medications_taken,
        fever=check_in.fever,
        shortness_of_breath=check_in.shortness_of_breath,
        swelling=check_in.swelling,
    )

    final_risk = check_in.risk_level or assessed_risk
    final_recommendation = check_in.ai_recommendation or recommendation

    record = CheckIn(
        patient_id=check_in.patient_id,
        patient_name=check_in.patient_name,
        pain_level=check_in.pain_level,
        medications_taken=check_in.medications_taken,
        fever=check_in.fever,
        shortness_of_breath=check_in.shortness_of_breath,
        swelling=check_in.swelling,
        symptoms_notes=check_in.symptoms_notes,
        risk_level=final_risk,
        ai_recommendation=final_recommendation,
    )

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@app.get(
    "/check-ins",
    response_model=List[CheckInResponse],
    tags=["Monitoring"],
    summary="List all post-discharge check-ins",
)
def list_check_ins(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """Retrieves check-in logs ordered from latest to oldest."""
    return db.query(CheckIn).order_by(CheckIn.id.desc()).offset(skip).limit(limit).all()


@app.get(
    "/check-ins/{check_in_id}",
    response_model=CheckInResponse,
    tags=["Monitoring"],
    summary="Get check-in details by ID",
)
def get_check_in_by_id(check_in_id: int, db: Session = Depends(get_db)):
    """Fetches a specific check-in record."""
    record = db.query(CheckIn).filter(CheckIn.id == check_in_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Check-in record with ID {check_in_id} not found.",
        )
    return record


@app.get(
    "/check-ins/patient/{patient_id}",
    response_model=List[CheckInResponse],
    tags=["Monitoring"],
    summary="Get check-ins for a specific patient",
)
def get_patient_check_ins(patient_id: int, db: Session = Depends(get_db)):
    """Retrieves all check-in records for a given patient ID."""
    return db.query(CheckIn).filter(CheckIn.patient_id == patient_id).order_by(CheckIn.id.desc()).all()


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")  # Bind to 0.0.0.0 so phone on LAN can reach it
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)
