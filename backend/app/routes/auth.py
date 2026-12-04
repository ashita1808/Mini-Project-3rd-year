"""
auth.py - Authentication routes for Patient Registration, Login, and Current User Profile.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Hospital, User, Patient, UserRole
from app.schemas import (
    HospitalRegisterRequest,
    UserRegisterRequest,
    UserLoginRequest,
    TokenResponse,
)
from app.security import hash_password, verify_password, create_access_token
from app.dependencies import get_current_user
from app.services.patient_service import (
    generate_unique_hospital_invite_code,
    generate_unique_patient_code,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Patient Self-Registration",
)
def register_patient(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    """
    Registers a new patient account and creates their clinical patient profile.
    Patient accounts must provide an invite code issued by a registered hospital.
    """
    email_clean = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{payload.email}' already exists. Please sign in.",
        )

    hospital = (
        db.query(Hospital)
        .filter(Hospital.invite_code == payload.hospital_invite_code.strip().upper())
        .first()
    )
    if not hospital:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The hospital invite code is invalid. Check the code with your hospital.",
        )

    user = User(
        email=email_clean,
        password_hash=hash_password(payload.password),
        role=UserRole.PATIENT,
        hospital_id=hospital.id,
    )
    db.add(user)
    try:
        db.flush()
        patient_code = generate_unique_patient_code(db)
        patient = Patient(
            patient_id=patient_code,
            name=payload.name.strip(),
            age=payload.age,
            contact=payload.contact.strip() if payload.contact else None,
            condition=payload.condition.strip(),
            discharge_date=payload.discharge_date.strip(),
            user_id=user.id,
            hospital_id=hospital.id,
        )
        db.add(patient)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if db.query(User.id).filter(User.email == email_clean).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists. Please sign in.",
            ) from exc
        raise
    db.refresh(user)
    db.refresh(patient)

    token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role.value,
            "name": patient.name,
            "patient_id": patient.id,
            "patient_code": patient.patient_id,
        }
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "name": patient.name,
        "user_id": user.id,
        "patient_id": patient.id,
        "patient_code": patient.patient_id,
    }


@router.post(
    "/register/hospital",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a Hospital and Its First Staff Account",
)
def register_hospital(
    payload: HospitalRegisterRequest,
    db: Session = Depends(get_db),
):
    email_clean = payload.email.lower().strip()
    if db.query(User.id).filter(User.email == email_clean).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{email_clean}' already exists. Please sign in.",
        )

    hospital = Hospital(
        name=payload.hospital_name.strip(),
        invite_code=generate_unique_hospital_invite_code(db),
    )
    db.add(hospital)
    db.flush()
    user = User(
        email=email_clean,
        password_hash=hash_password(payload.password),
        role=UserRole.HOSPITAL_STAFF,
        hospital_id=hospital.id,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if db.query(User.id).filter(User.email == email_clean).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists. Please sign in.",
            ) from exc
        raise

    db.refresh(user)
    token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role.value,
            "name": hospital.name,
        }
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "name": hospital.name,
        "user_id": user.id,
    }


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="User Login (Patient or Hospital Staff)",
)
def login_user(payload: UserLoginRequest, db: Session = Depends(get_db)):
    """
    Authenticates a patient or hospital staff member and returns a signed JWT access token.
    """
    email_clean = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please check your credentials.",
        )

    # Fetch associated patient profile or staff display name
    name = user.email.split("@")[0].title()
    patient_id = None
    patient_code = None

    if user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == user.id).first()
        if patient:
            name = patient.name
            patient_id = patient.id
            patient_code = patient.patient_id
    elif user.role == UserRole.HOSPITAL_STAFF:
        name = user.hospital.name if user.hospital else "Hospital Care Team"

    token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role.value,
            "name": name,
            "patient_id": patient_id,
            "patient_code": patient_code,
        }
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "name": name,
        "user_id": user.id,
        "patient_id": patient_id,
        "patient_code": patient_code,
    }


@router.get(
    "/me",
    summary="Get Current Authenticated User Profile",
)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns the authenticated user's profile and linked patient record (if applicable).
    """
    data = {
        "id": current_user.id,
        "email": current_user.email,
        "role": current_user.role,
        "created_at": current_user.created_at,
    }
    if current_user.role == UserRole.PATIENT:
        patient = db.query(Patient).filter(Patient.user_id == current_user.id).first()
        if patient:
            data["patient"] = {
                "id": patient.id,
                "patient_id": patient.patient_id,
                "name": patient.name,
                "age": patient.age,
                "contact": patient.contact,
                "condition": patient.condition,
                "discharge_date": patient.discharge_date,
            }
    return data


@router.post(
    "/logout",
    summary="User Logout",
)
def logout_user():
    """Client clears local authentication token on logout."""
    return {"status": "success", "message": "Logged out successfully."}
