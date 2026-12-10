from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models import Link, LinkShare, User
from app.services.teams import MAX_ID, get_member_team
from app.services.users import get_or_create_user


class SelfShare(Exception):
    """The owner tried to share a link with themselves."""


class TeamNotFound(Exception):
    """The team does not exist, or the sharer is not a member of it."""


class AlreadyShared(Exception):
    """The user or team already has a share of this link. `target` is "user" or "team"."""

    def __init__(self, target: str):
        super().__init__(target)
        self.target = target


def list_shares(db: Session, link: Link) -> list[LinkShare]:
    """Every share of `link`, oldest first, with its user or team loaded."""
    query = (
        select(LinkShare)
        .where(LinkShare.link_id == link.id)
        .options(selectinload(LinkShare.user), selectinload(LinkShare.team))
        .order_by(LinkShare.created_at, LinkShare.id)
    )
    return list(db.scalars(query))


def _save(db: Session, share: LinkShare, target: str) -> LinkShare:
    db.add(share)
    try:
        db.commit()
    except IntegrityError:  # a racing request created the same share first
        db.rollback()
        raise AlreadyShared(target) from None
    db.refresh(share)
    return share


def share_with_user(db: Session, link: Link, email: str, permission: str) -> LinkShare:
    """Share with the user who has this (normalized, valid) email, creating the user if needed."""
    user, _ = get_or_create_user(db, email)
    if user.id == link.owner_id:
        raise SelfShare
    exists = select(LinkShare.id).where(LinkShare.link_id == link.id, LinkShare.user_id == user.id)
    if db.scalar(exists) is not None:
        raise AlreadyShared("user")
    return _save(db, LinkShare(link_id=link.id, user_id=user.id, permission=permission), "user")


def share_with_team(db: Session, sharer: User, link: Link, team_id: int, permission: str) -> LinkShare:
    """Share with a team the sharer belongs to."""
    if get_member_team(db, sharer, team_id) is None:
        raise TeamNotFound
    exists = select(LinkShare.id).where(LinkShare.link_id == link.id, LinkShare.team_id == team_id)
    if db.scalar(exists) is not None:
        raise AlreadyShared("team")
    return _save(db, LinkShare(link_id=link.id, team_id=team_id, permission=permission), "team")


def get_share(db: Session, link: Link, share_id: int) -> LinkShare | None:
    """The share if it exists and belongs to `link`."""
    if not 1 <= share_id <= MAX_ID:
        return None
    return db.scalar(select(LinkShare).where(LinkShare.id == share_id, LinkShare.link_id == link.id))


def set_permission(db: Session, share: LinkShare, permission: str) -> LinkShare:
    share.permission = permission
    db.commit()
    db.refresh(share)
    return share


def delete_share(db: Session, share: LinkShare) -> None:
    db.delete(share)
    db.commit()
