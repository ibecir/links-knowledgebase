"""Sign-in tokens: a JWT that names the user, signed with JWT_SECRET.

Sign-in is email-only (see specs/mission.md), so the token is not a security boundary:
it only tells the API which user this browser signed in as, and until when.
"""

from datetime import UTC, datetime, timedelta

import jwt

from app.config import settings
from app.models import User

ALGORITHM = "HS256"


def create_access_token(user: User, now: datetime | None = None) -> str:
    issued_at = now or datetime.now(UTC)
    claims = {
        "sub": str(user.id),  # JWT requires `sub` to be a string
        "email": user.email,
        "iat": issued_at,
        "exp": issued_at + timedelta(days=settings.jwt_expire_days),
    }
    return jwt.encode(claims, settings.jwt_secret, algorithm=ALGORITHM)


def read_user_id(token: str) -> int | None:
    """The user id in a valid token, or None if it is malformed, wrongly signed or expired."""
    try:
        claims = jwt.decode(
            token, settings.jwt_secret, algorithms=[ALGORITHM], options={"require": ["sub", "exp"]}
        )
    except jwt.PyJWTError:
        return None
    try:
        return int(claims["sub"])
    except (TypeError, ValueError):
        return None
