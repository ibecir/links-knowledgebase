from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Link, User
from app.routers.deps import get_current_user
from app.schemas.link import LinkCreate, LinkRead
from app.services.links import create_link, list_own_links

router = APIRouter(prefix="/links", tags=["links"])


@router.post("", response_model=LinkRead, status_code=status.HTTP_201_CREATED)
def add_link(
    body: LinkCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Link:
    """Save a link for the current user. It always starts as `pending`."""
    return create_link(db, user, body.url, body.title)


@router.get("", response_model=list[LinkRead])
def list_links(
    scope: Literal["mine"] = "mine",
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Link]:
    """The current user's own links, newest first."""
    return list_own_links(db, user, limit, offset)
