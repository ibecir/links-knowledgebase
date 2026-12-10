from urllib.parse import urlsplit

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Link, User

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


def list_own_links(db: Session, owner: User, limit: int, offset: int) -> list[Link]:
    """The owner's links, newest first."""
    query = (
        select(Link)
        .where(Link.owner_id == owner.id)
        .order_by(Link.created_at.desc(), Link.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(query))


# PostgreSQL `integer` ids run from 1 to 2**31 - 1; a larger number would make the query fail.
MAX_LINK_ID = 2**31 - 1


def get_own_link(db: Session, owner: User, link_id: int) -> Link | None:
    """The link if it exists and belongs to `owner`, otherwise None.

    Phase 16 replaces this owner-only check with services/access.py.
    """
    if not 1 <= link_id <= MAX_LINK_ID:
        return None
    return db.scalar(select(Link).where(Link.id == link_id, Link.owner_id == owner.id))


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
