from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.exceptions import RequestValidationError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Link, User
from app.routers.deps import get_current_user
from app.schemas.link import LinkCreate, LinkRead, LinkUpdate
from app.services.access import Permission, at_least, get_link_with_permission, permissions_for
from app.services.links import create_link, delete_link, list_links, update_link
from app.services.teams import get_member_team

router = APIRouter(prefix="/links", tags=["links"])


@router.post("", response_model=LinkRead, status_code=status.HTTP_201_CREATED)
def add_link(
    body: LinkCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LinkRead:
    """Save a link for the current user. It always starts as `pending`."""
    return LinkRead.of(create_link(db, user, body.url, body.title), "owner")


def bad_query(field: str, message: str) -> RequestValidationError:
    return RequestValidationError([{"type": "value_error", "loc": ("query", field), "msg": message, "input": None}])


@router.get("", response_model=list[LinkRead], responses={404: {"description": "Team not found (scope=team)"}})
def read_links(
    scope: Literal["mine", "shared", "team"] = "mine",
    team_id: int | None = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LinkRead]:
    """Links newest first. `mine`: your own; `shared`: other people's links shared with you,
    directly or through a team; `team` (with `team_id`, members only): every link shared with that team."""
    if scope == "team" and team_id is None:
        raise bad_query("team_id", "team_id is required when scope is team")
    if scope != "team" and team_id is not None:
        raise bad_query("team_id", "team_id is only allowed when scope is team")
    if scope == "team" and get_member_team(db, user, team_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Team not found")

    links = list_links(db, user, scope, limit, offset, team_id)
    permissions = permissions_for(db, user, links)
    return [LinkRead.of(link, permissions[link.id]) for link in links]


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
def read_link(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LinkRead:
    """A link the current user owns or that is shared with them."""
    return LinkRead.of(*link_or_404(db, user, link_id))


@router.patch(
    "/{link_id}", response_model=LinkRead, responses={**NOT_FOUND, 403: {"description": FORBIDDEN["edit"]}}
)
def edit_link(
    link_id: int,
    body: LinkUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LinkRead:
    """Change the URL and/or title (`edit` or owner). Fields left out are not changed; `title: null` clears it."""
    link, permission = link_or_404(db, user, link_id, needed="edit")
    return LinkRead.of(update_link(db, link, body.model_dump(exclude_unset=True)), permission)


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
