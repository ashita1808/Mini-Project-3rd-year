"""Create a hospital staff account in the configured database."""

import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app.database import SessionLocal, init_db
from app.models import Hospital, User, UserRole
from app.security import hash_password
from app.services.patient_service import generate_unique_hospital_invite_code


def create_hospital_staff(
    db: Session,
    hospital_name: str,
    email: str,
    password: str,
) -> User:
    try:
        normalized_email = str(TypeAdapter(EmailStr).validate_python(email)).lower()
    except ValidationError as exc:
        raise ValueError("Enter a valid staff email address.") from exc

    if not 6 <= len(password) <= 128:
        raise ValueError("Password must be between 6 and 128 characters.")
    normalized_hospital_name = hospital_name.strip()
    if not 2 <= len(normalized_hospital_name) <= 150:
        raise ValueError("Hospital name must be between 2 and 150 characters.")
    if db.query(User).filter(User.email == normalized_email).first():
        raise ValueError(
            f"An account for {normalized_email} already exists; no changes were made."
        )

    hospital = Hospital(
        name=normalized_hospital_name,
        invite_code=generate_unique_hospital_invite_code(db),
    )
    db.add(hospital)
    db.flush()
    user = User(
        email=normalized_email,
        password_hash=hash_password(password),
        role=UserRole.HOSPITAL_STAFF,
        hospital_id=hospital.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main() -> None:
    hospital_name = input("Hospital name: ").strip()
    email = input("Hospital staff email: ").strip()
    password = getpass.getpass("New password (6-128 characters): ")
    if password != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords do not match; no account was created.")

    init_db()
    db = SessionLocal()
    try:
        user = create_hospital_staff(db, hospital_name, email, password)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    finally:
        db.close()

    print(f"Hospital staff account created for {user.email}.")
    print(f"Patient invite code: {user.hospital.invite_code}")


if __name__ == "__main__":
    main()
