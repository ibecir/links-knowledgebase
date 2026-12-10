from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Link, LinkShare, User
from app.routers.deps import get_current_user
from app.routers.links import link_or_404
from app.schemas.share import ShareCreate, ShareRead, ShareUpdate
from app.services.shares import (
    AlreadyShared,
    SelfShare,
    TeamNotFound,
    delete_share,
    get_share,
    list_shares,
    set_permission,
    share_with_team,
    share_with_user,
)

router = APIRouter(prefix="/links/{link_id}/shares", tags=["shares"])

OWNER_ONLY = "Only the owner can share this link"
RESPONSES = {
    403: {"description": OWNER_ONLY},
    404: {"description": "Link not found (or you have no access to it)"},
}


def owned_link(db: Session, user: User, link_id: int) -> Link:
    """The link, if the caller owns it: 404 without access, 403 for `view` and `edit`."""
    return link_or_404(db, user, link_id, needed="owner", forbidden=OWNER_ONLY)[0]


def share_or_404(db: Session, link: Link, share_id: int) -> LinkShare:
    share = get_share(db, link, share_id)
    if share is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Share not found")
    return share


@router.post(
    "",
    response_model=ShareRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        **RESPONSES,
        400: {"description": "You cannot share a link with yourself"},
        409: {"description": "Already shared with this user or team"},
    },
)
def add_share(
    link_id: int,
    body: ShareCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LinkShare:
    """Share a link with a person (by email; created if needed) or a team you belong to. Owner only."""
    link = owned_link(db, user, link_id)
    try:
        if body.email is not None:
            return share_with_user(db, link, body.email, body.permission)
        return share_with_team(db, user, link, body.team_id, body.permission)
    except SelfShare:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You cannot share a link with yourself") from None
    except TeamNotFound:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Team not found") from None
    except AlreadyShared as error:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Already shared with this {error.target}") from None


@router.get("", response_model=list[ShareRead], responses=RESPONSES)
def read_shares(link_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[LinkShare]:
    """Every share of a link, oldest first. Not paged. Owner only."""
    return list_shares(db, owned_link(db, user, link_id))


@router.patch("/{share_id}", response_model=ShareRead, responses=RESPONSES)
def change_share(
    link_id: int,
    share_id: int,
    body: ShareUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LinkShare:
    """Change a share's permission. Owner only."""
    share = share_or_404(db, owned_link(db, user, link_id), share_id)
    return set_permission(db, share, body.permission)


@router.delete("/{share_id}", status_code=status.HTTP_204_NO_CONTENT, responses=RESPONSES)
def revoke_share(
    link_id: int,
    share_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Revoke a share. Owner only."""
    delete_share(db, share_or_404(db, owned_link(db, user, link_id), share_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
