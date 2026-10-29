"""
hospital.py - Hospital staff clinical triage dashboard, patient lists, and flag review endpoints.
"""

from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.database import get_db
from app.models import User, Patient, CheckIn, ReviewFlag, FlagSeverity, FlagStatus
from app.schemas import (
    HospitalDashboardStats,
    PatientResponse,
    ReviewFlagResponse,
    ReviewFlagUpdate,
)
from app.dependencies import require_hospital_staff
from app.services.patient_service import enrich_patient_summary

router = APIRouter(prefix="/api/hospital", tags=["Hospital Staff"])


@router.get(
    "/dashboard",
    response_model=HospitalDashboardStats,
    summary="Get Staff Clinical Triage Dashboard Metrics",
)
def get_hospital_dashboard(
    current_user: User = Depends(require_hospital_staff),
    db: Session = Depends(get_db),
):
    """
    Computes real clinical monitoring metrics directly from SQLite records:
    - Total enrolled post-discharge patients
    - Total check-ins recorded
    - Pending triage safety flags
    - High-severity alerts
    - Real 7-day activity chart aggregation
    """
    total_patients = db.query(func.count(Patient.id)).scalar() or 0
    checkins_completed = db.query(func.count(CheckIn.id)).scalar() or 0
    pending_flags = (
        db.query(func.count(ReviewFlag.id))
        .filter(ReviewFlag.status == FlagStatus.PENDING)
        .scalar()
        or 0
    )
    high_priority_flags = (
        db.query(func.count(ReviewFlag.id))
        .filter(
            ReviewFlag.status == FlagStatus.PENDING,
            ReviewFlag.severity == FlagSeverity.HIGH,
        )
        .scalar()
        or 0
    )

    # Recent check-ins with attached patient info
    recent_checkins = (
        db.query(CheckIn)
        .order_by(CheckIn.submitted_at.desc())
        .limit(10)
        .all()
    )

    # Recent flags with attached patient name and code
    flags_raw = (
        db.query(ReviewFlag, Patient.name, Patient.patient_id)
        .join(Patient, ReviewFlag.patient_id == Patient.id)
        .order_by(desc(ReviewFlag.created_at))
        .limit(10)
        .all()
    )
    recent_flags: List[dict] = []
    for flag, pat_name, pat_code in flags_raw:
        recent_flags.append({
            "id": flag.id,
            "patient_id": flag.patient_id,
            "checkin_id": flag.checkin_id,
            "flag_type": flag.flag_type,
            "severity": flag.severity,
            "reason": flag.reason,
            "status": flag.status,
            "created_at": flag.created_at,
            "reviewed_at": flag.reviewed_at,
            "review_note": flag.review_note,
            "reviewed_by": flag.reviewed_by,
            "patient_name": pat_name,
            "patient_code": pat_code,
        })

    # Aggregate 7-day check-in counts from stored timestamps
    now = datetime.now(timezone.utc)
    chart_labels = []
    chart_counts = []
    chart_flag_counts = []

    for i in range(6, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        day_label = day_start.strftime("%b %d")
        chart_labels.append(day_label)

        # Count checkins on this day
        cnt = (
            db.query(func.count(CheckIn.id))
            .filter(CheckIn.submitted_at >= day_start, CheckIn.submitted_at < day_end)
            .scalar()
            or 0
        )
        chart_counts.append(cnt)

        # Count flags generated on this day
        f_cnt = (
            db.query(func.count(ReviewFlag.id))
            .filter(ReviewFlag.created_at >= day_start, ReviewFlag.created_at < day_end)
            .scalar()
            or 0
        )
        chart_flag_counts.append(f_cnt)

    activity_chart = {
        "labels": chart_labels,
        "datasets": [
            {
                "label": "Daily Check-Ins",
                "data": chart_counts,
                "borderColor": "#0d6efd",
                "backgroundColor": "rgba(13, 110, 253, 0.15)",
                "fill": True,
            },
            {
                "label": "Symptom Flags Raised",
                "data": chart_flag_counts,
                "borderColor": "#dc3545",
                "backgroundColor": "rgba(220, 53, 69, 0.15)",
                "fill": True,
            },
        ],
    }

    return {
        "total_patients": total_patients,
        "checkins_completed": checkins_completed,
        "pending_flags": pending_flags,
        "high_priority_flags": high_priority_flags,
        "recent_checkins": recent_checkins,
        "recent_flags": recent_flags,
        "activity_chart": activity_chart,
    }


@router.get(
    "/patients",
    response_model=List[PatientResponse],
    summary="List Hospital Patients with Search & Filter",
)
def list_hospital_patients(
    search: Optional[str] = Query(None, description="Search by name, ID, or condition"),
    filter_status: Optional[str] = Query("all", description="'all', 'flagged', or 'pending'"),
    current_user: User = Depends(require_hospital_staff),
    db: Session = Depends(get_db),
):
    """
    Returns patient records with their latest check-in and pending flag counts.
    Supports search query and triage status filtering.
    """
    query = db.query(Patient)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            (Patient.name.ilike(search_pattern))
            | (Patient.patient_id.ilike(search_pattern))
            | (Patient.condition.ilike(search_pattern))
        )

    patients = query.order_by(Patient.id.desc()).all()
    summaries = [enrich_patient_summary(db, p) for p in patients]

    if filter_status == "flagged" or filter_status == "pending":
        summaries = [s for s in summaries if s["pending_flags_count"] > 0]

    return summaries


@router.get(
    "/flags",
    response_model=List[ReviewFlagResponse],
    summary="List Symptom Review Flags",
)
def list_review_flags(
    status_filter: Optional[str] = Query(None, description="'pending' or 'reviewed'"),
    severity: Optional[str] = Query(None, description="'high', 'medium', or 'low'"),
    current_user: User = Depends(require_hospital_staff),
    db: Session = Depends(get_db),
):
    """Retrieves review flags with attached patient name and code."""
    query = (
        db.query(ReviewFlag, Patient.name, Patient.patient_id)
        .join(Patient, ReviewFlag.patient_id == Patient.id)
    )

    if status_filter:
        query = query.filter(ReviewFlag.status == status_filter.lower().strip())
    if severity:
        query = query.filter(ReviewFlag.severity == severity.lower().strip())

    records = query.order_by(desc(ReviewFlag.created_at)).all()

    result = []
    for flag, pat_name, pat_code in records:
        result.append({
            "id": flag.id,
            "patient_id": flag.patient_id,
            "checkin_id": flag.checkin_id,
            "flag_type": flag.flag_type,
            "severity": flag.severity,
            "reason": flag.reason,
            "status": flag.status,
            "created_at": flag.created_at,
            "reviewed_at": flag.reviewed_at,
            "review_note": flag.review_note,
            "reviewed_by": flag.reviewed_by,
            "patient_name": pat_name,
            "patient_code": pat_code,
        })
    return result


@router.patch(
    "/flags/{flag_id}",
    response_model=ReviewFlagResponse,
    summary="Review and Resolve a Safety Flag",
)
def update_review_flag(
    flag_id: int,
    payload: ReviewFlagUpdate,
    current_user: User = Depends(require_hospital_staff),
    db: Session = Depends(get_db),
):
    """
    Allows authorized hospital staff to record a review note and mark a safety flag as reviewed.
    Persists changes to the SQLite database.
    """
    flag = db.query(ReviewFlag).filter(ReviewFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Review flag with ID {flag_id} not found.",
        )

    flag.status = payload.status
    flag.review_note = payload.review_note.strip()
    flag.reviewed_at = datetime.now(timezone.utc)
    flag.reviewed_by = current_user.email

    # Check if all flags for the associated checkin are now reviewed
    unreviewed_count = (
        db.query(func.count(ReviewFlag.id))
        .filter(
            ReviewFlag.checkin_id == flag.checkin_id,
            ReviewFlag.status == FlagStatus.PENDING,
            ReviewFlag.id != flag.id,
        )
        .scalar()
        or 0
    )
    if unreviewed_count == 0 and payload.status == FlagStatus.REVIEWED:
        checkin = db.query(CheckIn).filter(CheckIn.id == flag.checkin_id).first()
        if checkin:
            checkin.review_status = "reviewed"

    db.commit()
    db.refresh(flag)

    patient = db.query(Patient).filter(Patient.id == flag.patient_id).first()
    return {
        "id": flag.id,
        "patient_id": flag.patient_id,
        "checkin_id": flag.checkin_id,
        "flag_type": flag.flag_type,
        "severity": flag.severity,
        "reason": flag.reason,
        "status": flag.status,
        "created_at": flag.created_at,
        "reviewed_at": flag.reviewed_at,
        "review_note": flag.review_note,
        "reviewed_by": flag.reviewed_by,
        "patient_name": patient.name if patient else None,
        "patient_code": patient.patient_id if patient else None,
    }
