"""
checkins.py - Daily health check-in submission and history endpoints.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, CheckIn, Patient, UserRole
from app.schemas import CheckInCreate, CheckInResponse
from app.dependencies import get_current_user, require_patient
from app.services.patient_service import get_patient_by_user_id
from app.services.checkin_service import record_checkin

router = APIRouter(prefix="/api/checkins", tags=["Check-ins"])


@router.post(
    "",
    response_model=CheckInResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit Daily Health Check-in",
)
def submit_checkin(
    payload: CheckInCreate,
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """
    Submits a daily post-discharge health check-in.
    Applies clinical safety rules, raises review flags if symptoms warrant,
    and returns immediate safety advice along with the saved check-in.
    """
    patient = get_patient_by_user_id(db, current_user.id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No patient profile found for this user account.",
        )

    checkin, urgent_advisory = record_checkin(db, patient, payload)

    # Prepare response with flags and safety advisory
    res_dict = {
        "id": checkin.id,
        "patient_id": checkin.patient_id,
        "reported_mood": checkin.reported_mood,
        "fever": checkin.fever,
        "increased_pain": checkin.increased_pain,
        "wound_redness_or_discharge": checkin.wound_redness_or_discharge,
        "unusual_weight_gain_or_swelling": checkin.unusual_weight_gain_or_swelling,
        "medication_adherence": checkin.medication_adherence,
        "original_notes": checkin.original_notes,
        "detected_language": checkin.detected_language,
        "additional_notes": checkin.additional_notes,
        "english_translation": checkin.english_translation,
        "translation_status": checkin.translation_status,
        "translation_error": checkin.translation_error,
        "submitted_at": checkin.submitted_at,
        "review_status": checkin.review_status,
        "flags": checkin.flags,
        "urgent_advisory": urgent_advisory,
    }
    return res_dict


@router.get(
    "/me",
    response_model=List[CheckInResponse],
    summary="Get Current Patient's Check-in History",
)
def get_my_checkins(
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """Returns the authenticated patient's past check-in logs in descending chronological order."""
    patient = get_patient_by_user_id(db, current_user.id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No patient profile found for this user account.",
        )

    checkins = (
        db.query(CheckIn)
        .filter(CheckIn.patient_id == patient.id)
        .order_by(CheckIn.submitted_at.desc())
        .all()
    )
    return checkins


@router.get(
    "/{checkin_id}",
    response_model=CheckInResponse,
    summary="Get Specific Check-in by ID",
)
def get_checkin_by_id(
    checkin_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetches a check-in record. Enforces privacy for patients."""
    checkin = db.query(CheckIn).filter(CheckIn.id == checkin_id).first()
    if not checkin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Check-in record with ID {checkin_id} not found.",
        )

    # Privacy verification
    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user_id(db, current_user.id)
        if not patient or checkin.patient_id != patient.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: You cannot view another patient's check-in record.",
            )

    return checkin
