"""Create a hospital staff account in the configured database."""

import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app.database import SessionLocal, init_db
from app.models import User, UserRole
from app.security import hash_password


def create_hospital_staff(db: Session, email: str, password: str) -> User:
    try:
        normalized_email = str(TypeAdapter(EmailStr).validate_python(email)).lower()
    except ValidationError as exc:
        raise ValueError("Enter a valid staff email address.") from exc

    if not 6 <= len(password) <= 128:
        raise ValueError("Password must be between 6 and 128 characters.")
    if db.query(User).filter(User.email == normalized_email).first():
        raise ValueError(
            f"An account for {normalized_email} already exists; no changes were made."
        )

    user = User(
        email=normalized_email,
        password_hash=hash_password(password),
        role=UserRole.HOSPITAL_STAFF,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main() -> None:
    email = input("Hospital staff email: ").strip()
    password = getpass.getpass("New password (6-128 characters): ")
    if password != getpass.getpass("Confirm password: "):
        raise SystemExit("Passwords do not match; no account was created.")

    init_db()
    db = SessionLocal()
    try:
        user = create_hospital_staff(db, email, password)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    finally:
        db.close()

    print(f"Hospital staff account created for {user.email}.")


if __name__ == "__main__":
    main()
