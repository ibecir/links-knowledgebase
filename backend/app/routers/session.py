from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.routers.deps import get_current_user
from app.schemas.user import SessionRequest, UserRead
from app.services.users import get_or_create_user

router = APIRouter(prefix="/session", tags=["session"])


@router.post(
    "",
    response_model=UserRead,
    status_code=status.HTTP_200_OK,
    responses={201: {"model": UserRead, "description": "User created"}},
)
def sign_in(body: SessionRequest, response: Response, db: Session = Depends(get_db)) -> User:
    """Sign in with an email: returns the user, creating it (201) if it is new."""
    user, created = get_or_create_user(db, body.email)
    if created:
        response.status_code = status.HTTP_201_CREATED
    return user


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> User:
    """The user named in the X-User-Email header."""
    return user
