from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models import Team, TeamMember, User
from app.services.users import get_or_create_user

MAX_TEAM_NAME_LENGTH = 100


class NameTaken(Exception):
    """The owner already has a team with this name (ignoring case)."""


class AlreadyMember(Exception):
    """The user is already a member of the team."""


def normalize_team_name(raw: str) -> str:
    return raw.strip()


def _name_taken(db: Session, owner_id: int, name: str, exclude_team_id: int | None = None) -> bool:
    query = select(Team.id).where(Team.owner_id == owner_id, func.lower(Team.name) == func.lower(name))
    if exclude_team_id is not None:
        query = query.where(Team.id != exclude_team_id)
    return db.scalar(query.limit(1)) is not None


def _commit_name(db: Session) -> None:
    """Commit; a unique-name clash from a racing request becomes NameTaken."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise NameTaken from None


def create_team(db: Session, owner: User, name: str) -> Team:
    """Create a team owned by `owner`, who also becomes its first member."""
    if _name_taken(db, owner.id, name):
        raise NameTaken
    team = Team(name=name, owner=owner)
    team.memberships.append(TeamMember(user=owner))
    db.add(team)
    _commit_name(db)
    db.refresh(team)
    return team


def list_user_teams(db: Session, user: User) -> list[Team]:
    """Every team `user` belongs to, newest first, with members loaded."""
    query = (
        select(Team)
        .join(TeamMember, TeamMember.team_id == Team.id)
        .where(TeamMember.user_id == user.id)
        .options(selectinload(Team.members))
        .order_by(Team.created_at.desc(), Team.id.desc())
    )
    return list(db.scalars(query))


# PostgreSQL `integer` ids run from 1 to 2**31 - 1; a larger number would make the query fail.
MAX_ID = 2**31 - 1


def get_member_team(db: Session, user: User, team_id: int) -> Team | None:
    """The team if it exists and `user` is a member of it, otherwise None."""
    if not 1 <= team_id <= MAX_ID:
        return None
    query = (
        select(Team)
        .join(TeamMember, TeamMember.team_id == Team.id)
        .where(Team.id == team_id, TeamMember.user_id == user.id)
    )
    return db.scalar(query)


def rename_team(db: Session, team: Team, name: str) -> Team:
    """Rename `team`. Its own current name (in any case) is not a clash."""
    if _name_taken(db, team.owner_id, name, exclude_team_id=team.id):
        raise NameTaken
    team.name = name
    _commit_name(db)
    db.refresh(team)
    return team


def delete_team(db: Session, team: Team) -> None:
    """Delete `team`; the database removes its memberships."""
    db.delete(team)
    db.commit()


def add_member(db: Session, team: Team, email: str) -> User:
    """Add the user with this (normalized, valid) email, creating the user if needed."""
    user, _ = get_or_create_user(db, email)
    if db.get(TeamMember, (team.id, user.id)) is not None:
        raise AlreadyMember
    db.add(TeamMember(team_id=team.id, user_id=user.id))
    try:
        db.commit()
    except IntegrityError:  # a racing request added the same member first
        db.rollback()
        raise AlreadyMember from None
    return user


def remove_member(db: Session, team: Team, user_id: int) -> bool:
    """Remove a membership. False when that user is not a member of `team`."""
    if not 1 <= user_id <= MAX_ID:
        return False
    membership = db.get(TeamMember, (team.id, user_id))
    if membership is None:
        return False
    db.delete(membership)
    db.commit()
    return True
