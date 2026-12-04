"""
schemas.py - Pydantic models for request validation and response serialization in CareBridge AI.
"""

from datetime import datetime
from typing import List, Optional, Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from pydantic import BaseModel, EmailStr, Field, ConfigDict, computed_field, field_validator
from app.models import UserRole, FlagSeverity, FlagStatus
from app.translation import normalize_language


# -----------------------------------------------------------------------------
# Auth Schemas
# -----------------------------------------------------------------------------

class UserRegisterRequest(BaseModel):
    """
    Patient self-registration schema linked to a hospital invite code.
    """
    name: str = Field(..., min_length=2, max_length=100, example="Aarav Sharma")
    email: EmailStr = Field(..., example="aarav.sharma@example.com")
    password: str = Field(..., min_length=6, max_length=128, example="Patient123!")
    age: int = Field(..., ge=1, le=120, example=58)
    contact: Optional[str] = Field(None, max_length=50, example="+91 98765 43210")
    condition: str = Field(..., min_length=2, max_length=200, example="Congestive Heart Failure")
    discharge_date: str = Field(..., example="2026-10-24")
    hospital_invite_code: str = Field(..., min_length=8, max_length=32)


class HospitalRegisterRequest(BaseModel):
    hospital_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)

    @field_validator("hospital_name")
    @classmethod
    def normalize_hospital_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Hospital name must contain at least two characters.")
        return normalized


class UserLoginRequest(BaseModel):
    email: EmailStr = Field(..., example="aarav.sharma@example.com")
    password: str = Field(..., min_length=1, example="Patient123!")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    name: str
    user_id: int
    patient_id: Optional[int] = None
    patient_code: Optional[str] = None


class HospitalProfileResponse(BaseModel):
    name: str
    invite_code: str


class UserProfileResponse(BaseModel):
    id: int
    email: str
    role: UserRole
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Review Flag Schemas
# -----------------------------------------------------------------------------

class ReviewFlagResponse(BaseModel):
    id: int
    patient_id: int
    checkin_id: int
    flag_type: str
    severity: FlagSeverity
    reason: str
    status: FlagStatus
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    review_note: Optional[str] = None
    reviewed_by: Optional[str] = None
    patient_name: Optional[str] = None
    patient_code: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ReviewFlagUpdate(BaseModel):
    review_note: str = Field(..., min_length=2, max_length=1000, example="Nurse followed up with patient. Advised on medication adherence.")
    status: FlagStatus = Field(default=FlagStatus.REVIEWED)


# -----------------------------------------------------------------------------
# Check-In Schemas
# -----------------------------------------------------------------------------

class CheckInCreate(BaseModel):
    reported_mood: str = Field(
        default="good",
        description="How the patient is feeling: 'great', 'good', 'fair', 'poor'",
        example="good",
    )
    fever: bool = Field(default=False, description="Experiencing fever or chills")
    increased_pain: bool = Field(default=False, description="Experiencing increased or worsening pain")
    wound_redness_or_discharge: bool = Field(default=False, description="Redness, swelling, or drainage from wound site")
    unusual_weight_gain_or_swelling: bool = Field(default=False, description="Sudden weight gain or leg/ankle swelling")
    medication_adherence: bool = Field(default=True, description="Followed prescribed medication schedule")
    patient_language: str = Field(
        default="auto",
        description="Selected message language: hindi, marathi, bengali, tamil, or english",
    )
    additional_notes: Optional[str] = Field(None, max_length=1000, description="Notes in any Indian language or English")

    @field_validator("patient_language")
    @classmethod
    def validate_patient_language(cls, value: str) -> str:
        return normalize_language(value)


class CheckInResponse(BaseModel):
    id: int
    patient_id: int
    reported_mood: str
    fever: bool
    increased_pain: bool
    wound_redness_or_discharge: bool
    unusual_weight_gain_or_swelling: bool
    medication_adherence: bool
    original_notes: Optional[str] = None
    detected_language: Optional[str] = "en"
    additional_notes: Optional[str] = None
    english_translation: Optional[str] = None
    translation_status: str = "not_required"
    translation_error: Optional[str] = None
    patient_name: Optional[str] = None
    patient_code: Optional[str] = None
    submitted_at: datetime
    review_status: str
    flags: List[ReviewFlagResponse] = []
    urgent_advisory: Optional[str] = None

    @computed_field
    @property
    def language_name(self) -> str:
        indic_map = {
            "hi": "Hindi (हिन्दी)",
            "hindi": "Hindi",
            "ta": "Tamil (தமிழ்)",
            "tamil": "Tamil",
            "te": "Telugu (తెలుగు)",
            "bn": "Bengali (বাংলা)",
            "bengali": "Bengali",
            "mr": "Marathi (मराठी)",
            "marathi": "Marathi",
            "english": "English",
            "gu": "Gujarati (ગુજરાતી)",
            "kn": "Kannada (ಕನ್ನಡ)",
            "ml": "Malayalam (മലയാളം)",
            "pa": "Punjabi (ਪੰਜਾਬੀ)",
            "ur": "Urdu (اردو)",
            "or": "Odia (ଓଡ଼ିଆ)",
            "as": "Assamese (অসমীয়া)",
            "en": "English",
        }
        return indic_map.get(self.detected_language or "en", "English")

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Patient Schemas
# -----------------------------------------------------------------------------

class PatientResponse(BaseModel):
    id: int
    patient_id: str
    name: str
    age: int
    contact: Optional[str] = None
    condition: str
    discharge_date: str
    created_at: datetime
    user_id: Optional[int] = None
    latest_checkin: Optional[CheckInResponse] = None
    pending_flags_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class PatientDetailResponse(PatientResponse):
    checkins: List[CheckInResponse] = []
    flags: List[ReviewFlagResponse] = []


class ReminderPreferencesUpdate(BaseModel):
    enabled: bool = False
    reminder_time: str = Field(default="09:00", description="Patient-local time in HH:MM format")
    timezone: str = Field(default="Asia/Kolkata", max_length=100)

    @field_validator("reminder_time")
    @classmethod
    def validate_reminder_time(cls, value: str) -> str:
        try:
            return datetime.strptime(value, "%H:%M").strftime("%H:%M")
        except ValueError as exc:
            raise ValueError("Reminder time must use HH:MM format.") from exc

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError("Timezone must be a valid IANA timezone.") from exc
        return value


class ReminderPreferencesResponse(ReminderPreferencesUpdate):
    email: EmailStr
    email_delivery_configured: bool


# -----------------------------------------------------------------------------
# Hospital Dashboard Schemas
# -----------------------------------------------------------------------------

class HospitalDashboardStats(BaseModel):
    total_patients: int
    checkins_completed: int
    pending_flags: int
    high_priority_flags: int
    recent_checkins: List[CheckInResponse] = []
    recent_flags: List[ReviewFlagResponse] = []
    activity_chart: dict = Field(
        default_factory=dict,
        description="Chart.js ready daily activity aggregated from SQLite records",
    )


# -----------------------------------------------------------------------------
# ML Prediction Schemas
# -----------------------------------------------------------------------------

class ReadmissionPredictionRequest(BaseModel):
    age: int = Field(..., ge=1, le=120, example=65)
    condition: str = Field(..., example="Congestive Heart Failure")
    days_post_discharge: int = Field(default=5, ge=0, example=5)
    fever: bool = Field(default=False)
    increased_pain: bool = Field(default=False)
    wound_redness_or_discharge: bool = Field(default=False)
    unusual_weight_gain_or_swelling: bool = Field(default=False)
    medication_adherence: bool = Field(default=True)


class ReadmissionPredictionResponse(BaseModel):
    status: str = Field(..., example="not_configured")
    message: str = Field(..., example="Trained Random Forest model artifact is not yet integrated.")
    model_name: str = "RandomForestReadmissionClassifier"
    model_version: Optional[str] = None
    risk_score: Optional[float] = None
    risk_category: Optional[str] = None
    confidence: Optional[float] = None
    features_analyzed: dict = Field(default_factory=dict)


# -----------------------------------------------------------------------------
# Diagnostics
# -----------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str = "healthy"
    app_name: str = "CareBridge AI"
    version: str = "0.3.0"
    database: str = "sqlite"
