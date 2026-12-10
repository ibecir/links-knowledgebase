from urllib.parse import urlsplit

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Link, LinkShare, User
from app.services.access import shares_reaching

MAX_URL_LENGTH = 2048
MAX_TITLE_LENGTH = 500
ALLOWED_SCHEMES = {"http", "https"}


def normalize_url(raw: str) -> str:
    """Trim surrounding spaces. The URL is otherwise kept exactly as the user typed it."""
    return raw.strip()


def is_valid_url(url: str) -> bool:
    """An http(s) URL with a host, no spaces and at most 2048 characters."""
    if not url or len(url) > MAX_URL_LENGTH or any(ch.isspace() for ch in url):
        return False
    try:
        parts = urlsplit(url)
        hostname = parts.hostname
    except ValueError:  # e.g. a malformed IPv6 host such as "http://[::1"
        return False
    return parts.scheme.lower() in ALLOWED_SCHEMES and bool(hostname)


def normalize_title(raw: str | None) -> str | None:
    """Trim spaces; a blank title becomes None."""
    if raw is None:
        return None
    title = raw.strip()
    return title or None


def create_link(db: Session, owner: User, url: str, title: str | None) -> Link:
    """Save a new link for `owner`. `url` and `title` must already be validated."""
    link = Link(url=url, title=title, owner=owner)
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


def list_links(
    db: Session, user: User, scope: str, limit: int, offset: int, team_id: int | None = None
) -> list[Link]:
    """One page of links, newest first, with their owners loaded.

    - `mine`: the user's own links
    - `shared`: other people's links shared with the user, directly or through any team
    - `team`: every link shared with `team_id` (the caller must already be checked as a member)
    """
    query = select(Link).options(selectinload(Link.owner))
    if scope == "mine":
        query = query.where(Link.owner_id == user.id)
    elif scope == "shared":
        reaching = select(LinkShare.link_id).where(shares_reaching(user))
        query = query.where(Link.owner_id != user.id, Link.id.in_(reaching))
    elif scope == "team":
        query = query.where(Link.id.in_(select(LinkShare.link_id).where(LinkShare.team_id == team_id)))
    else:
        raise ValueError(f"Unknown scope: {scope}")
    query = query.order_by(Link.created_at.desc(), Link.id.desc()).limit(limit).offset(offset)
    return list(db.scalars(query))


def update_link(db: Session, link: Link, changes: dict) -> Link:
    """Apply already validated `url` and/or `title` changes."""
    for field in ("url", "title"):
        if field in changes:
            setattr(link, field, changes[field])
    db.commit()
    db.refresh(link)
    return link


def delete_link(db: Session, link: Link) -> None:
    db.delete(link)
    db.commit()
