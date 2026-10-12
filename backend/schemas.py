"""
schemas.py - Pydantic schemas for data validation and serialization in CareBridge AI.

Defines request/response schemas for Users, Check-ins, and API status endpoints.
"""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from models import UserRole, RiskLevel


# -----------------------------------------------------------------------------
# Base & Health Schemas
# -----------------------------------------------------------------------------

class RootResponse(BaseModel):
    """Schema for root endpoint response."""
    project: str = Field(..., example="CareBridge AI")
    message: str = Field(..., example="Welcome to CareBridge AI Backend")
    version: str = Field(..., example="0.1.0")
    docs_url: str = Field(..., example="/docs")


class HealthResponse(BaseModel):
    """Schema for general health check."""
    status: str = Field(..., example="healthy")
    app_name: str = Field(..., example="CareBridge AI")
    version: str = Field(..., example="0.1.0")


class DBHealthResponse(BaseModel):
    """Schema for database connection health check."""
    status: str = Field(..., example="healthy")
    database: str = Field(..., example="sqlite")
    message: str = Field(..., example="Database connection established successfully.")


class NetworkInfoResponse(BaseModel):
    """Schema for local network IPs to easily connect mobile devices."""
    detected_ip: str
    port: int
    android_emulator_url: str
    physical_device_url: str
    all_ips: List[str]


# -----------------------------------------------------------------------------
# User Schemas
# -----------------------------------------------------------------------------

class UserBase(BaseModel):
    """Shared properties for User schemas."""
    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description="Full name of the user",
        example="Aarav Sharma",
    )
    email: EmailStr = Field(
        ...,
        description="Unique valid email address",
        example="aarav.sharma@example.com",
    )
    role: UserRole = Field(
        default=UserRole.PATIENT,
        description="Role must be either 'patient' or 'hospital_staff'",
        example="patient",
    )


class UserCreate(UserBase):
    """Schema used when registering / creating a new User."""
    password: str = Field(
        ...,
        min_length=6,
        max_length=128,
        description="Plain text password (minimum 6 characters)",
        example="Secret123!",
    )


class UserResponse(UserBase):
    """Schema returned to clients when retrieving a User (never returns passwords)."""
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------------------------------------------
# Check-In & Post-Discharge Monitoring Schemas
# -----------------------------------------------------------------------------

class CheckInCreate(BaseModel):
    """Schema for submitting a patient post-discharge check-in via Android App or Voice Agent."""
    patient_id: Optional[int] = Field(None, description="Optional ID of registered patient")
    patient_name: str = Field(..., min_length=2, max_length=100, example="Aarav Sharma")
    pain_level: int = Field(default=0, ge=0, le=10, description="Pain score from 0 (none) to 10 (severe)")
    medications_taken: bool = Field(default=True, description="Whether prescribed medications were taken")
    fever: bool = Field(default=False, description="Presence of fever or elevated temperature")
    shortness_of_breath: bool = Field(default=False, description="Presence of shortness of breath or dyspnea")
    swelling: bool = Field(default=False, description="Presence of abnormal swelling or wound inflammation")
    symptoms_notes: Optional[str] = Field(None, max_length=500, description="Voice transcript or user notes")
    risk_level: Optional[RiskLevel] = Field(None, description="Assessed risk level, auto-computed if omitted")
    ai_recommendation: Optional[str] = Field(None, max_length=500, description="AI or triage recommendation")


class CheckInResponse(BaseModel):
    """Schema returned when retrieving check-in records."""
    id: int
    patient_id: Optional[int]
    patient_name: str
    pain_level: int
    medications_taken: bool
    fever: bool
    shortness_of_breath: bool
    swelling: bool
    symptoms_notes: Optional[str]
    risk_level: RiskLevel
    ai_recommendation: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
