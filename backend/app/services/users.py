import re

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import User

# Deliberately simple: one "@", no spaces, and a dot in the domain. Identity here is not a
# security boundary (see specs/mission.md), so we don't need a full RFC 5322 parser.
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MAX_EMAIL_LENGTH = 320


def normalize_email(raw: str) -> str:
    """Trim spaces and lowercase, so 'Ana@X.com ' and 'ana@x.com' are the same user."""
    return raw.strip().lower()


def is_valid_email(email: str) -> bool:
    return len(email) <= MAX_EMAIL_LENGTH and EMAIL_PATTERN.fullmatch(email) is not None


def get_or_create_user(db: Session, email: str) -> tuple[User, bool]:
    """Return (user, created) for an already normalized, valid email."""
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        return user, False

    user = User(email=email)
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # Another request created the same user between our SELECT and INSERT.
        db.rollback()
        return db.scalar(select(User).where(User.email == email)), False
    db.refresh(user)
    return user, True
