from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.services.users import get_or_create_user, is_valid_email, normalize_email


def get_current_user(
    x_user_email: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    """The user named in the X-User-Email header, created on first use."""
    if x_user_email is None or not x_user_email.strip():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "X-User-Email header is required")

    email = normalize_email(x_user_email)
    if not is_valid_email(email):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Invalid email in X-User-Email header")

    user, _ = get_or_create_user(db, email)
    return user
