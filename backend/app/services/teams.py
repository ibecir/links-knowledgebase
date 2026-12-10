from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models import Team, TeamMember, User

MAX_TEAM_NAME_LENGTH = 100


class NameTaken(Exception):
    """The owner already has a team with this name (ignoring case)."""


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
