from contextlib import contextmanager

import pytest
from mcp import Client

from app import mcp_server
from app.services.teams import add_member, create_team
from app.services.users import get_or_create_user

ANA = "ana@example.com"
BOB = "bob@example.com"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client(db, monkeypatch):
    """An in-memory MCP client whose tools use the rolled-back test session."""

    @contextmanager
    def test_session():
        yield db

    monkeypatch.setattr(mcp_server, "open_session", test_session)
    async with Client(mcp_server.mcp) as c:
        yield c


async def call(client, tool, **arguments):
    result = await client.call_tool(tool, arguments)
    assert not result.is_error, result.content
    return result.structured_content


async def error(client, tool, **arguments) -> str:
    result = await client.call_tool(tool, arguments)
    assert result.is_error
    return result.content[0].text


@pytest.mark.anyio
async def test_lists_the_four_tools(client):
    tools = await client.list_tools()
    assert sorted(tool.name for tool in tools.tools) == ["add_link", "list_links", "list_teams", "share_link"]


@pytest.mark.anyio
async def test_add_link_then_list_it(client):
    link = await call(client, "add_link", email=" Ana@Example.com ", url=" https://example.com/a ", title="  A  ")
    assert link["url"] == "https://example.com/a"
    assert link["title"] == "A"
    assert link["owner_email"] == ANA
    assert link["permission"] == "owner"
    assert link["status"] == "pending"

    mine = await call(client, "list_links", email=ANA, scope="mine")
    assert [item["id"] for item in mine["result"]] == [link["id"]]


@pytest.mark.anyio
async def test_invalid_input_is_a_tool_error(client):
    assert "Invalid URL" in await error(client, "add_link", email=ANA, url="not a url")
    assert "Invalid email" in await error(client, "add_link", email="nobody", url="https://example.com")
    assert "limit" in await error(client, "list_links", email=ANA, limit=0)
    assert "team_id" in await error(client, "list_links", email=ANA, scope="team")


@pytest.mark.anyio
async def test_share_with_a_user_shows_in_their_shared_scope(client):
    link = await call(client, "add_link", email=ANA, url="https://example.com/shared")

    share = await call(client, "share_link", email=ANA, link_id=link["id"], share_with_email=BOB, permission="view")
    assert share["user"]["email"] == BOB
    assert share["permission"] == "view"

    shared = await call(client, "list_links", email=BOB, scope="shared")
    assert [(item["id"], item["permission"]) for item in shared["result"]] == [(link["id"], "view")]


@pytest.mark.anyio
async def test_a_link_without_access_is_not_found(client):
    link = await call(client, "add_link", email=ANA, url="https://example.com/private")
    message = await error(client, "share_link", email=BOB, link_id=link["id"], share_with_email=BOB, permission="view")
    assert "Link not found" in message
    assert (await call(client, "list_links", email=BOB, scope="shared"))["result"] == []


@pytest.mark.anyio
async def test_only_the_owner_can_share(client):
    link = await call(client, "add_link", email=ANA, url="https://example.com/edit")
    await call(client, "share_link", email=ANA, link_id=link["id"], share_with_email=BOB, permission="edit")
    message = await error(
        client, "share_link", email=BOB, link_id=link["id"], share_with_email="cem@example.com", permission="view"
    )
    assert "Only the owner can share this link" in message


@pytest.mark.anyio
async def test_share_errors_use_the_api_messages(client):
    link = await call(client, "add_link", email=ANA, url="https://example.com/x")
    args = {"email": ANA, "link_id": link["id"], "permission": "view"}
    assert "exactly one of email or team_id" in await error(client, "share_link", **args)
    assert "yourself" in await error(client, "share_link", share_with_email=ANA, **args)
    await call(client, "share_link", share_with_email=BOB, **args)
    assert "Already shared with this user" in await error(client, "share_link", share_with_email=BOB, **args)
    assert "Team not found" in await error(client, "share_link", team_id=2**31 - 1, **args)


@pytest.mark.anyio
async def test_teams_and_team_scope(client, db):
    ana, _ = get_or_create_user(db, ANA)
    team = create_team(db, ana, "Study group")
    add_member(db, team, BOB)

    teams = await call(client, "list_teams", email=BOB)
    assert [(item["name"], [m["email"] for m in item["members"]]) for item in teams["result"]] == [
        ("Study group", [ANA, BOB])
    ]

    link = await call(client, "add_link", email=ANA, url="https://example.com/team")
    await call(client, "share_link", email=ANA, link_id=link["id"], team_id=team.id, permission="view")
    team_links = await call(client, "list_links", email=BOB, scope="team", team_id=team.id)
    assert [item["id"] for item in team_links["result"]] == [link["id"]]

    assert "Team not found" in await error(client, "list_links", email="cem@example.com", scope="team", team_id=team.id)
