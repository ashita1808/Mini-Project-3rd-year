"""
patients.py - Patient profile and clinical record retrieval endpoints.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Patient, UserRole
from app.schemas import PatientResponse, PatientDetailResponse, CheckInResponse
from app.dependencies import get_current_user, require_patient
from app.services.patient_service import (
    get_patient_by_user_id,
    get_patient_by_id,
    enrich_patient_summary,
)

router = APIRouter(prefix="/api/patients", tags=["Patients"])


@router.get(
    "/me",
    response_model=PatientResponse,
    summary="Get Authenticated Patient's Clinical Profile",
)
def get_my_patient_profile(
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    """
    Returns the authenticated patient's clinical profile, discharge details,
    and latest check-in status.
    """
    patient = get_patient_by_user_id(db, current_user.id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No patient profile found for this user account.",
        )
    return enrich_patient_summary(db, patient)


@router.get(
    "/{patient_id}",
    response_model=PatientDetailResponse,
    summary="Get Detailed Patient Record",
)
def get_patient_details(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Fetches full patient record with check-in history and review flags.
    Enforces authorization: Patients can only access their own record.
    Hospital staff can access any patient record.
    """
    patient = get_patient_by_id(db, patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} not found.",
        )

    # Privacy check: Patients cannot access other patients' medical charts
    if current_user.role == UserRole.PATIENT and patient.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: You do not have permission to view another patient's medical records.",
        )

    summary = enrich_patient_summary(db, patient)
    summary["checkins"] = patient.checkins
    summary["flags"] = patient.flags
    return summary


@router.get(
    "/{patient_id}/checkins",
    response_model=List[CheckInResponse],
    summary="Get Check-in History for a Specific Patient",
)
def get_patient_checkins(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieves all recorded check-ins for a patient.
    Enforces authorization: Patients can only view their own check-ins.
    """
    patient = get_patient_by_id(db, patient_id)
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} not found.",
        )

    if current_user.role == UserRole.PATIENT and patient.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: You cannot view another patient's check-ins.",
        )

    return patient.checkins
