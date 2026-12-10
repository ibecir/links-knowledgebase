from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Link, User
from app.routers.deps import get_current_user
from app.schemas.link import LinkCreate, LinkRead, LinkUpdate
from app.services.access import Permission, at_least, get_link_with_permission
from app.services.links import create_link, delete_link, list_own_links, update_link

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


NOT_FOUND = {404: {"description": "Link not found (or you have no access to it)"}}
FORBIDDEN = {"edit": "You can only view this link", "owner": "Only the owner can delete this link"}


def link_or_404(
    db: Session, user: User, link_id: int, needed: Permission = "view", forbidden: str | None = None
) -> tuple[Link, Permission]:
    """The link and the caller's permission: 404 without access, 403 (`forbidden`) below `needed`."""
    found = get_link_with_permission(db, user, link_id)
    if found is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Link not found")
    if not at_least(found[1], needed):
        raise HTTPException(status.HTTP_403_FORBIDDEN, forbidden or FORBIDDEN[needed])
    return found



@router.get("/{link_id}", response_model=LinkRead, responses=NOT_FOUND)
def read_link(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Link:
    """A link the current user owns or that is shared with them."""
    return link_or_404(db, user, link_id)[0]


@router.patch(
    "/{link_id}", response_model=LinkRead, responses={**NOT_FOUND, 403: {"description": FORBIDDEN["edit"]}}
)
def edit_link(
    link_id: int,
    body: LinkUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Link:
    """Change the URL and/or title (`edit` or owner). Fields left out are not changed; `title: null` clears it."""
    link, _ = link_or_404(db, user, link_id, needed="edit")
    return update_link(db, link, body.model_dump(exclude_unset=True))


@router.delete(
    "/{link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={**NOT_FOUND, 403: {"description": FORBIDDEN["owner"]}},
)
def remove_link(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    """Delete a link. Owner only."""
    link, _ = link_or_404(db, user, link_id, needed="owner")
    delete_link(db, link)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
