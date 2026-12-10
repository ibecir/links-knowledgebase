from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Team, User
from app.routers.deps import get_current_user
from app.schemas.team import TeamCreate, TeamRead
from app.services.teams import NameTaken, create_team, list_user_teams

router = APIRouter(prefix="/teams", tags=["teams"])

NAME_TAKEN = "You already have a team with this name"


@router.post(
    "",
    response_model=TeamRead,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"description": NAME_TAKEN}},
)
def add_team(body: TeamCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Team:
    """Create a team. The current user owns it and is its first member."""
    try:
        return create_team(db, user, body.name)
    except NameTaken:
        raise HTTPException(status.HTTP_409_CONFLICT, NAME_TAKEN) from None


@router.get("", response_model=list[TeamRead])
def list_teams(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Team]:
    """The teams the current user belongs to (owned or not), newest first. Not paged."""
    return list_user_teams(db, user)
