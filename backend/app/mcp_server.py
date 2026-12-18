"""Link Manager as an MCP server, so AI assistants can save, list and share links.

Run from `backend/` with `python -m app.mcp_server` (stdio). Like a router, this module stays thin:
it validates the input with the API's schemas, calls `services/`, and returns the API's response shapes.
"""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Literal

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User
from app.schemas.link import LinkCreate, LinkRead
from app.schemas.share import ShareCreate, ShareRead
from app.schemas.team import TeamRead
from app.services.access import get_link_with_permission, permissions_for
from app.services.links import list_links as list_links_service
from app.services.links import create_link
from app.services.shares import AlreadyShared, SelfShare, TeamNotFound, share_with_team, share_with_user
from app.services.teams import get_member_team, list_user_teams
from app.services.users import get_or_create_user, is_valid_email, normalize_email

mcp = MCPServer(
    "Link Manager",
    instructions=(
        "Save, list and share links in Link Manager. Every tool acts as the user whose email you pass, "
        "with the same permissions as in the web app."
    ),
)


@contextmanager
def _session() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Each tool call opens its own session. Tests replace this with the rolled-back test session.
open_session = _session


def _first_error(error: ValidationError) -> str:
    return error.errors()[0]["msg"].removeprefix("Value error, ")


def _user(db: Session, email: str) -> User:
    """The user with this email, created if needed, as on sign-in."""
    email = normalize_email(email)
    if not is_valid_email(email):
        raise ToolError("Invalid email")
    return get_or_create_user(db, email)[0]


@mcp.tool()
def add_link(email: str, url: str, title: str | None = None) -> LinkRead:
    """Save a link for the user with this email. The URL must be http(s); the title is optional."""
    try:
        body = LinkCreate(url=url, title=title)
    except ValidationError as error:
        raise ToolError(_first_error(error)) from None
    with open_session() as db:
        user = _user(db, email)
        return LinkRead.of(create_link(db, user, body.url, body.title), "owner")


@mcp.tool()
def list_links(
    email: str,
    scope: Literal["mine", "shared", "team"] = "mine",
    team_id: int | None = None,
    limit: int = 50,
) -> list[LinkRead]:
    """The user's links, newest first. `mine`: their own; `shared`: other people's links shared with them;
    `team` (needs `team_id`): every link shared with a team they belong to."""
    if not 1 <= limit <= 100:
        raise ToolError("limit must be between 1 and 100")
    if (scope == "team") != (team_id is not None):
        raise ToolError("team_id is required when scope is team, and only allowed then")
    with open_session() as db:
        user = _user(db, email)
        if scope == "team" and get_member_team(db, user, team_id) is None:
            raise ToolError("Team not found")
        links = list_links_service(db, user, scope, limit, 0, team_id)
        permissions = permissions_for(db, user, links)
        return [LinkRead.of(link, permissions[link.id]) for link in links]


@mcp.tool()
def share_link(
    email: str,
    link_id: int,
    permission: Literal["view", "edit"],
    share_with_email: str | None = None,
    team_id: int | None = None,
) -> ShareRead:
    """Share one of the user's own links with a person (`share_with_email`) or a team they belong to
    (`team_id`): exactly one of the two. Only the link's owner can share it."""
    try:
        body = ShareCreate(email=share_with_email, team_id=team_id, permission=permission)
    except ValidationError as error:
        raise ToolError(_first_error(error)) from None
    with open_session() as db:
        user = _user(db, email)
        found = get_link_with_permission(db, user, link_id)
        if found is None:
            raise ToolError("Link not found")
        link, user_permission = found
        if user_permission != "owner":
            raise ToolError("Only the owner can share this link")
        try:
            if body.email is not None:
                share = share_with_user(db, link, body.email, body.permission)
            else:
                share = share_with_team(db, user, link, body.team_id, body.permission)
        except SelfShare:
            raise ToolError("You cannot share a link with yourself") from None
        except TeamNotFound:
            raise ToolError("Team not found") from None
        except AlreadyShared as error:
            raise ToolError(f"Already shared with this {error.target}") from None
        return ShareRead.model_validate(share)


@mcp.tool()
def list_teams(email: str) -> list[TeamRead]:
    """Every team the user belongs to, newest first, with its members."""
    with open_session() as db:
        return [TeamRead.model_validate(team) for team in list_user_teams(db, _user(db, email))]


if __name__ == "__main__":
    mcp.run()
