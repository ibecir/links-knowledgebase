from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.routers.deps import get_current_user
from app.schemas.user import SessionRequest, SessionResponse, UserRead
from app.services.auth import create_access_token
from app.services.users import get_or_create_user

router = APIRouter(prefix="/session", tags=["session"])


@router.post(
    "",
    response_model=SessionResponse,
    status_code=status.HTTP_200_OK,
    responses={201: {"model": SessionResponse, "description": "User created"}},
)
def sign_in(body: SessionRequest, response: Response, db: Session = Depends(get_db)) -> SessionResponse:
    """Sign in with an email: returns a token and the user, creating the user (201) if it is new."""
    user, created = get_or_create_user(db, body.email)
    if created:
        response.status_code = status.HTTP_201_CREATED
    return SessionResponse(access_token=create_access_token(user), user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> User:
    """The user the bearer token belongs to."""
    return user
