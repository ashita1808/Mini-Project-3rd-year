"""
models.py - SQLAlchemy ORM models for CareBridge AI.

Defines database entities:
- User (patient or hospital_staff credentials)
- Patient (clinical demographic & discharge record)
- CheckIn (daily post-discharge health report)
- ReviewFlag (automated clinical triage safety flags)
"""

from datetime import datetime, timezone
import enum
from typing import Optional
from sqlalchemy import (
    Column,
    Date,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Enum as SQLEnum,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.database import Base


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    HOSPITAL_STAFF = "hospital_staff"


class FlagSeverity(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class FlagStatus(str, enum.Enum):
    PENDING = "pending"
    REVIEWED = "reviewed"


class Hospital(Base):
    """Hospital workspace that owns staff and patient records."""
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(150), nullable=False)
    invite_code = Column(String(32), unique=True, index=True, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    users = relationship("User", back_populates="hospital")
    patients = relationship("Patient", back_populates="hospital")


class User(Base):
    """User authentication and role account."""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(
        SQLEnum(UserRole, native_enum=False, length=50),
        nullable=False,
        default=UserRole.PATIENT,
    )
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True, index=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # One-to-one relationship with Patient profile (if role is patient)
    patient = relationship("Patient", back_populates="user", uselist=False)
    hospital = relationship("Hospital", back_populates="users")

    def __repr__(self) -> str:
        return f"<User id={self.id} email='{self.email}' role='{self.role}'>"


class Patient(Base):
    """Patient clinical demographic and discharge profile."""
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    contact = Column(String(50), nullable=True)
    condition = Column(String(200), nullable=False)
    discharge_date = Column(String(50), nullable=False)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True, index=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Associated user login record
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=True)
    user = relationship("User", back_populates="patient")
    hospital = relationship("Hospital", back_populates="patients")

    # Relationships
    checkins = relationship(
        "CheckIn",
        back_populates="patient",
        cascade="all, delete-orphan",
        order_by="desc(CheckIn.submitted_at)",
    )
    flags = relationship(
        "ReviewFlag",
        back_populates="patient",
        cascade="all, delete-orphan",
        order_by="desc(ReviewFlag.created_at)",
    )
    reminder_preference = relationship(
        "ReminderPreference",
        back_populates="patient",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Patient id={self.id} code='{self.patient_id}' name='{self.name}'>"


class CheckIn(Base):
    """Daily health check-in log submitted by patient."""
    __tablename__ = "check_ins"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)

    reported_mood = Column(String(50), nullable=False, default="good")
    fever = Column(Boolean, nullable=False, default=False)
    increased_pain = Column(Boolean, nullable=False, default=False)
    wound_redness_or_discharge = Column(Boolean, nullable=False, default=False)
    unusual_weight_gain_or_swelling = Column(Boolean, nullable=False, default=False)
    medication_adherence = Column(Boolean, nullable=False, default=True)
    original_notes = Column(String(1000), nullable=True)
    detected_language = Column(String(50), nullable=False, default="en")
    additional_notes = Column(String(1000), nullable=True)
    translation_status = Column(
        String(20), nullable=False, default="not_required", server_default="not_required"
    )
    translation_error = Column(String(300), nullable=True)

    submitted_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    review_status = Column(String(50), nullable=False, default="normal")

    # Relationships
    patient = relationship("Patient", back_populates="checkins")
    flags = relationship(
        "ReviewFlag",
        back_populates="checkin",
        cascade="all, delete-orphan",
        order_by="desc(ReviewFlag.created_at)",
    )

    @property
    def english_translation(self) -> Optional[str]:
        """Expose the translated notes under an explicit API field name."""
        return self.additional_notes

    @property
    def patient_name(self) -> Optional[str]:
        return self.patient.name if self.patient else None

    @property
    def patient_code(self) -> Optional[str]:
        return self.patient.patient_id if self.patient else None

    def __repr__(self) -> str:
        return f"<CheckIn id={self.id} patient_id={self.patient_id} status='{self.review_status}'>"


class ReviewFlag(Base):
    """Clinical triage safety flag generated by symptom rules engine."""
    __tablename__ = "review_flags"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    checkin_id = Column(Integer, ForeignKey("check_ins.id"), nullable=False, index=True)

    flag_type = Column(String(100), nullable=False)
    severity = Column(
        SQLEnum(FlagSeverity, native_enum=False, length=20),
        nullable=False,
        default=FlagSeverity.MEDIUM,
    )
    reason = Column(String(500), nullable=False)
    status = Column(
        SQLEnum(FlagStatus, native_enum=False, length=20),
        nullable=False,
        default=FlagStatus.PENDING,
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    review_note = Column(String(1000), nullable=True)
    reviewed_by = Column(String(100), nullable=True)

    # Relationships
    patient = relationship("Patient", back_populates="flags")
    checkin = relationship("CheckIn", back_populates="flags")

    def __repr__(self) -> str:
        return f"<ReviewFlag id={self.id} type='{self.flag_type}' severity='{self.severity}' status='{self.status}'>"


class ReminderPreference(Base):
    """Patient's opt-in settings for daily check-in email reminders."""
    __tablename__ = "reminder_preferences"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(
        Integer, ForeignKey("patients.id"), nullable=False, unique=True, index=True
    )
    enabled = Column(Boolean, nullable=False, default=False)
    reminder_time = Column(String(5), nullable=False, default="09:00")
    timezone = Column(String(100), nullable=False, default="Asia/Kolkata")

    patient = relationship("Patient", back_populates="reminder_preference")


class ReminderDelivery(Base):
    """Tracks one reminder per patient-local calendar day and retry state."""
    __tablename__ = "reminder_deliveries"
    __table_args__ = (
        UniqueConstraint("patient_id", "reminder_date", name="uq_reminder_patient_date"),
    )

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    reminder_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    attempts = Column(Integer, nullable=False, default=0)
    last_attempt_at = Column(DateTime(timezone=True), nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    error = Column(String(500), nullable=True)
