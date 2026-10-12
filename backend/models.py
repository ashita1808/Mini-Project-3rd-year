"""
models.py - SQLAlchemy database models for CareBridge AI.

Defines the User model with role-based restrictions (patient, hospital_staff)
and the CheckIn model for post-discharge monitoring and readmission risk tracking.
"""

from datetime import datetime, timezone
import enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum
from database import Base


class UserRole(str, enum.Enum):
    """
    Allowed roles for users within CareBridge AI.
    Restricted strictly to 'patient' and 'hospital_staff'.
    """
    PATIENT = "patient"
    HOSPITAL_STAFF = "hospital_staff"


class RiskLevel(str, enum.Enum):
    """
    Readmission risk levels determined by clinical rule scoring or AI assessment.
    """
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


class User(Base):
    """
    User model representing patients and hospital personnel.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(
        Enum(UserRole, native_enum=False, length=50),
        nullable=False,
        default=UserRole.PATIENT,
    )
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email='{self.email}' role='{self.role}'>"


class CheckIn(Base):
    """
    Post-discharge check-in log recorded by patient or AI voice agent.
    """
    __tablename__ = "check_ins"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, nullable=True, index=True)
    patient_name = Column(String(100), nullable=False)
    pain_level = Column(Integer, nullable=False, default=0)
    medications_taken = Column(Boolean, nullable=False, default=True)
    fever = Column(Boolean, nullable=False, default=False)
    shortness_of_breath = Column(Boolean, nullable=False, default=False)
    swelling = Column(Boolean, nullable=False, default=False)
    symptoms_notes = Column(String(500), nullable=True)
    risk_level = Column(
        Enum(RiskLevel, native_enum=False, length=20),
        nullable=False,
        default=RiskLevel.LOW,
    )
    ai_recommendation = Column(String(500), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<CheckIn id={self.id} patient='{self.patient_name}' risk='{self.risk_level}'>"
