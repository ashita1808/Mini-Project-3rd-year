"""Patient reminder preference endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_patient
from app.models import ReminderPreference, User
from app.schemas import ReminderPreferencesResponse, ReminderPreferencesUpdate
from app.services.daily_reminder_service import email_delivery_configured
from app.services.patient_service import get_patient_by_user_id

router = APIRouter(prefix="/api/reminders", tags=["Reminders"])


def _get_or_create_preference(db: Session, patient_id: int) -> ReminderPreference:
    preference = (
        db.query(ReminderPreference)
        .filter(ReminderPreference.patient_id == patient_id)
        .first()
    )
    if preference is None:
        preference = ReminderPreference(patient_id=patient_id)
        db.add(preference)
        db.commit()
        db.refresh(preference)
    return preference


def _response(
    preference: ReminderPreference,
    current_user: User,
) -> ReminderPreferencesResponse:
    return ReminderPreferencesResponse(
        enabled=preference.enabled,
        reminder_time=preference.reminder_time,
        timezone=preference.timezone,
        email=current_user.email,
        email_delivery_configured=email_delivery_configured(),
    )


def _current_patient_id(db: Session, current_user: User) -> int:
    patient = get_patient_by_user_id(db, current_user.id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No patient profile found for this user account.",
        )
    return patient.id


@router.get(
    "/preferences",
    response_model=ReminderPreferencesResponse,
    summary="Get Daily Check-in Reminder Preferences",
)
def get_reminder_preferences(
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    patient_id = _current_patient_id(db, current_user)
    preference = (
        db.query(ReminderPreference)
        .filter(ReminderPreference.patient_id == patient_id)
        .first()
    )
    if preference is None:
        preference = ReminderPreference(
            patient_id=patient_id,
            enabled=False,
            reminder_time="09:00",
            timezone="Asia/Kolkata",
        )
    return _response(preference, current_user)


@router.put(
    "/preferences",
    response_model=ReminderPreferencesResponse,
    summary="Update Daily Check-in Reminder Preferences",
)
def update_reminder_preferences(
    payload: ReminderPreferencesUpdate,
    current_user: User = Depends(require_patient),
    db: Session = Depends(get_db),
):
    patient_id = _current_patient_id(db, current_user)
    preference = _get_or_create_preference(db, patient_id)
    preference.enabled = payload.enabled
    preference.reminder_time = payload.reminder_time
    preference.timezone = payload.timezone
    db.commit()
    db.refresh(preference)
    return _response(preference, current_user)
