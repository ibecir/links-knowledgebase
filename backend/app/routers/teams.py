from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Team, User
from app.routers.deps import get_current_user
from app.schemas.team import MemberAdd, MemberRead, TeamCreate, TeamRead, TeamRename
from app.services.teams import (
    AlreadyMember,
    NameTaken,
    add_member,
    create_team,
    delete_team,
    get_member_team,
    list_user_teams,
    remove_member,
    rename_team,
)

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


NOT_FOUND = {404: {"description": "Team not found (or you are not a member)"}}
OWNER_ONLY = {403: {"description": "Only the team owner can do this"}, **NOT_FOUND}


def member_team_or_404(db: Session, user: User, team_id: int) -> Team:
    team = get_member_team(db, user, team_id)
    if team is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Team not found")
    return team


def owned_team_or_403(db: Session, user: User, team_id: int) -> Team:
    """The team, if `user` owns it: 404 for non-members, 403 for other members."""
    team = member_team_or_404(db, user, team_id)
    if team.owner_id != user.id:
        raise forbidden()
    return team


def forbidden() -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, "Only the team owner can do this")


@router.patch("/{team_id}", response_model=TeamRead, responses={**OWNER_ONLY, 409: {"description": NAME_TAKEN}})
def edit_team(
    team_id: int,
    body: TeamRename,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Team:
    """Rename a team. Owner only."""
    team = owned_team_or_403(db, user, team_id)
    try:
        return rename_team(db, team, body.name)
    except NameTaken:
        raise HTTPException(status.HTTP_409_CONFLICT, NAME_TAKEN) from None


@router.delete("/{team_id}", status_code=status.HTTP_204_NO_CONTENT, responses=OWNER_ONLY)
def remove_team(team_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    """Delete a team and its memberships. Owner only."""
    delete_team(db, owned_team_or_403(db, user, team_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{team_id}/members",
    response_model=MemberRead,
    status_code=status.HTTP_201_CREATED,
    responses={**OWNER_ONLY, 409: {"description": "Already a member"}},
)
def add_team_member(
    team_id: int,
    body: MemberAdd,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    """Add a member by email. Owner only. A user who has never signed in is created."""
    team = owned_team_or_403(db, user, team_id)
    try:
        return add_member(db, team, body.email)
    except AlreadyMember:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already a member") from None


@router.delete(
    "/{team_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        400: {"description": "The owner cannot leave the team"},
        403: {"description": "Only the owner can remove someone else"},
        404: {"description": "Team not found, or that user is not a member"},
    },
)
def remove_team_member(
    team_id: int,
    user_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Remove a member. The owner can remove anyone else; a member can remove only themselves (leave)."""
    team = member_team_or_404(db, user, team_id)
    if user_id != user.id and team.owner_id != user.id:
        raise forbidden()
    if user_id == team.owner_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The owner cannot leave the team")
    if not remove_member(db, team, user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
