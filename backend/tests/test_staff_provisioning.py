from pathlib import Path
import sys

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base
from app.models import Hospital, User, UserRole
from app.security import verify_password
from provision_hospital_staff import create_hospital_staff


def test_create_hospital_staff_hashes_password_and_normalizes_email():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    db = sessionmaker(bind=engine)()

    user = create_hospital_staff(
        db, "Example Hospital", " Staff@Example.com ", "Secret123!"
    )

    assert user.email == "staff@example.com"
    assert user.role == UserRole.HOSPITAL_STAFF
    assert user.hospital.name == "Example Hospital"
    assert len(user.hospital.invite_code) == 16
    assert user.password_hash != "Secret123!"
    assert verify_password("Secret123!", user.password_hash)
    db.close()
    engine.dispose()


def test_create_hospital_staff_does_not_replace_existing_account():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    db = sessionmaker(bind=engine)()
    existing = User(
        email="staff@example.com",
        password_hash="existing-hash",
        role=UserRole.HOSPITAL_STAFF,
    )
    db.add(existing)
    db.commit()

    with pytest.raises(ValueError, match="already exists"):
        create_hospital_staff(
            db, "Example Hospital", "staff@example.com", "NewSecret123!"
        )

    assert db.query(User).filter(User.email == "staff@example.com").count() == 1
    assert db.query(Hospital).count() == 0
    db.close()
    engine.dispose()
