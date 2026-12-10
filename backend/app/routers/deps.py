from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.services.auth import read_user_id

# auto_error=False so we answer with our own 401 body instead of FastAPI's default.
bearer = HTTPBearer(auto_error=False)

# A database session for the request (see app.database.get_db).
DbSession = Annotated[Session, Depends(get_db)]


def unauthorized(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"})


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: DbSession,
) -> User:
    """The user named by the `Authorization: Bearer <token>` header."""
    if credentials is None:
        raise unauthorized("Not authenticated")

    user_id = read_user_id(credentials.credentials)
    user = db.get(User, user_id) if user_id is not None and 1 <= user_id <= 2**31 - 1 else None
    if user is None:
        raise unauthorized("Invalid or expired token")
    return user


# The signed-in user; every route that needs one takes `user: CurrentUser`.
CurrentUser = Annotated[User, Depends(get_current_user)]
