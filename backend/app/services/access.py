"""The one place that decides what a user may do with a link.

A user's permission on a link is `owner` if they own it, otherwise the highest of their direct
share and the shares of every team they belong to, otherwise None. It is worked out on every
request, so leaving a team or revoking a share takes effect at once.
"""

from typing import Literal

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import Link, LinkShare, TeamMember, User

Permission = Literal["owner", "edit", "view"]

RANK = {"view": 1, "edit": 2, "owner": 3}

# PostgreSQL `integer` ids run from 1 to 2**31 - 1; a larger number would make the query fail.
MAX_ID = 2**31 - 1


def at_least(permission: Permission | None, needed: Permission) -> bool:
    """True when `permission` is `needed` or higher."""
    return permission is not None and RANK[permission] >= RANK[needed]


def user_team_ids(user: User):
    """A subquery of the ids of the teams `user` belongs to."""
    return select(TeamMember.team_id).where(TeamMember.user_id == user.id)


def shares_reaching(user: User):
    """A condition matching the shares that give `user` access: direct, or through a team."""
    return or_(LinkShare.user_id == user.id, LinkShare.team_id.in_(user_team_ids(user)))


def permissions_for(db: Session, user: User, links: list[Link]) -> dict[int, Permission | None]:
    """The user's permission on each link, keyed by link id, in one query."""
    result: dict[int, Permission | None] = {
        link.id: ("owner" if link.owner_id == user.id else None) for link in links
    }
    shared_ids = [link_id for link_id, permission in result.items() if permission is None]
    if not shared_ids:
        return result
    rows = db.execute(
        select(LinkShare.link_id, LinkShare.permission).where(
            LinkShare.link_id.in_(shared_ids), shares_reaching(user)
        )
    )
    for link_id, permission in rows:
        if not at_least(result[link_id], permission):
            result[link_id] = permission
    return result


def get_permission(db: Session, user: User, link: Link) -> Permission | None:
    return permissions_for(db, user, [link])[link.id]


def get_link_with_permission(db: Session, user: User, link_id: int) -> tuple[Link, Permission] | None:
    """The link and the user's permission on it, or None when it is missing or out of reach."""
    if not 1 <= link_id <= MAX_ID:
        return None
    link = db.get(Link, link_id)
    if link is None:
        return None
    permission = get_permission(db, user, link)
    return None if permission is None else (link, permission)
