"""
patient_service.py - Clinical patient profile and record operations.
"""

from typing import Optional, Dict, Any
import secrets
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models import Hospital, Patient, CheckIn, ReviewFlag, FlagStatus


def generate_unique_patient_code(db: Session) -> str:
    """
    Generates a sequential human-readable patient identifier like PAT-1001.
    """
    count = db.query(func.count(Patient.id)).scalar() or 0
    return f"PAT-{1001 + count}"


def generate_unique_hospital_invite_code(db: Session) -> str:
    """Generates a high-entropy invite code unique across hospital workspaces."""
    while True:
        code = secrets.token_hex(8).upper()
        if not db.query(Hospital.id).filter(Hospital.invite_code == code).first():
            return code


def get_patient_by_user_id(db: Session, user_id: int) -> Optional[Patient]:
    """Retrieves patient profile associated with an authenticated user ID."""
    return db.query(Patient).filter(Patient.user_id == user_id).first()


def get_patient_by_id(db: Session, patient_id: int) -> Optional[Patient]:
    """Retrieves patient by internal database primary key."""
    return db.query(Patient).filter(Patient.id == patient_id).first()


def get_patient_by_code(db: Session, patient_code: str) -> Optional[Patient]:
    """Retrieves patient by unique clinical patient_id code (e.g. PAT-1001)."""
    return db.query(Patient).filter(Patient.patient_id == patient_code).first()


def enrich_patient_summary(db: Session, patient: Patient) -> Dict[str, Any]:
    """
    Builds a summary dictionary including latest check-in and pending flag count.
    """
    latest_checkin = (
        db.query(CheckIn)
        .filter(CheckIn.patient_id == patient.id)
        .order_by(CheckIn.submitted_at.desc())
        .first()
    )
    pending_flags_count = (
        db.query(func.count(ReviewFlag.id))
        .filter(ReviewFlag.patient_id == patient.id, ReviewFlag.status == FlagStatus.PENDING)
        .scalar()
        or 0
    )

    return {
        "id": patient.id,
        "patient_id": patient.patient_id,
        "name": patient.name,
        "age": patient.age,
        "contact": patient.contact,
        "condition": patient.condition,
        "discharge_date": patient.discharge_date,
        "created_at": patient.created_at,
        "user_id": patient.user_id,
        "latest_checkin": latest_checkin,
        "pending_flags_count": pending_flags_count,
    }
