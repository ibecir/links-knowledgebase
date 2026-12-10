from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Link, User
from app.routers.deps import get_current_user
from app.schemas.link import LinkCreate, LinkRead, LinkUpdate
from app.services.links import create_link, delete_link, get_own_link, list_own_links, update_link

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


NOT_FOUND = {404: {"description": "Link not found (or not yours)"}}


def own_link_or_404(db: Session, user: User, link_id: int) -> Link:
    link = get_own_link(db, user, link_id)
    if link is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Link not found")
    return link


@router.get("/{link_id}", response_model=LinkRead, responses=NOT_FOUND)
def read_link(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Link:
    """One of the current user's links."""
    return own_link_or_404(db, user, link_id)


@router.patch("/{link_id}", response_model=LinkRead, responses=NOT_FOUND)
def edit_link(
    link_id: int,
    body: LinkUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Link:
    """Change the URL and/or title. Fields left out are not changed; `title: null` clears it."""
    link = own_link_or_404(db, user, link_id)
    return update_link(db, link, body.model_dump(exclude_unset=True))


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
def remove_link(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    """Delete one of the current user's links."""
    delete_link(db, own_link_or_404(db, user, link_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
