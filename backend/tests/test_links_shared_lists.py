"""GET /api/links?scope=shared and ?scope=team&team_id=…, and owner_email/permission on links."""

import pytest


def create_link(client, headers, url):
    response = client.post("/api/links", json={"url": url}, headers=headers)
    assert response.status_code == 201
    return response.json()


def create_team(client, headers, name="Study group", members=()):
    team = client.post("/api/teams", json={"name": name}, headers=headers).json()
    for email in members:
        client.post(f"/api/teams/{team['id']}/members", json={"email": email}, headers=headers)
    return team


def share(client, headers, link_id, **body):
    response = client.post(f"/api/links/{link_id}/shares", json=body, headers=headers)
    assert response.status_code == 201
    return response.json()


def ids(response):
    assert response.status_code == 200
    return [link["id"] for link in response.json()]


@pytest.fixture
def carol(headers_for):
    return headers_for("carol@example.com")


def test_every_link_response_has_owner_email_and_permission(client, ana, bob):
    link = create_link(client, ana, "https://a.example")
    assert link["owner_email"] == "ana@example.com"
    assert link["permission"] == "owner"

    share(client, ana, link["id"], email="bob@example.com", permission="edit")
    seen_by_bob = client.get(f"/api/links/{link['id']}", headers=bob).json()
    assert seen_by_bob["owner_email"] == "ana@example.com"
    assert seen_by_bob["permission"] == "edit"

    edited = client.patch(f"/api/links/{link['id']}", json={"title": "T"}, headers=bob).json()
    assert edited["permission"] == "edit"

    mine = client.get("/api/links", headers=ana).json()
    assert mine[0]["permission"] == "owner"


# --- scope=shared ---------------------------------------------------------------------------


def test_shared_lists_direct_and_team_shares_newest_first(client, ana, bob, carol):
    team = create_team(client, carol, members=["bob@example.com"])
    direct = create_link(client, ana, "https://direct.example")
    through_team = create_link(client, carol, "https://team.example")
    not_shared = create_link(client, ana, "https://private.example")
    share(client, ana, direct["id"], email="bob@example.com", permission="view")
    share(client, carol, through_team["id"], team_id=team["id"], permission="edit")

    response = client.get("/api/links?scope=shared", headers=bob)

    assert ids(response) == [through_team["id"], direct["id"]]
    by_id = {link["id"]: link for link in response.json()}
    assert by_id[direct["id"]]["permission"] == "view"
    assert by_id[direct["id"]]["owner_email"] == "ana@example.com"
    assert by_id[through_team["id"]]["permission"] == "edit"
    assert not_shared["id"] not in by_id


def test_shared_lists_a_link_once_with_the_highest_permission(client, ana, bob):
    team = create_team(client, ana, members=["bob@example.com"])
    link = create_link(client, ana, "https://both.example")
    share(client, ana, link["id"], email="bob@example.com", permission="view")
    share(client, ana, link["id"], team_id=team["id"], permission="edit")

    response = client.get("/api/links?scope=shared", headers=bob)

    assert ids(response) == [link["id"]]
    assert response.json()[0]["permission"] == "edit"


def test_shared_leaves_out_your_own_links(client, ana, bob):
    team = create_team(client, ana, members=["bob@example.com"])
    link = create_link(client, ana, "https://own.example")
    share(client, ana, link["id"], team_id=team["id"], permission="view")

    assert ids(client.get("/api/links?scope=shared", headers=ana)) == []
    assert ids(client.get("/api/links?scope=shared", headers=bob)) == [link["id"]]


def test_shared_is_empty_after_leaving_the_team(client, ana, bob, db):
    team = create_team(client, ana, members=["bob@example.com"])
    link = create_link(client, ana, "https://gone.example")
    share(client, ana, link["id"], team_id=team["id"], permission="view")
    bob_id = next(m["id"] for m in client.get("/api/teams", headers=bob).json()[0]["members"] if m["email"] == "bob@example.com")

    client.delete(f"/api/teams/{team['id']}/members/{bob_id}", headers=bob)

    assert ids(client.get("/api/links?scope=shared", headers=bob)) == []


def test_shared_is_paged(client, ana, bob):
    links = [create_link(client, ana, f"https://{i}.example") for i in range(3)]
    for link in links:
        share(client, ana, link["id"], email="bob@example.com", permission="view")

    first = ids(client.get("/api/links?scope=shared&limit=2&offset=0", headers=bob))
    rest = ids(client.get("/api/links?scope=shared&limit=2&offset=2", headers=bob))

    assert first + rest == [link["id"] for link in reversed(links)]


# --- scope=team -----------------------------------------------------------------------------


def test_team_lists_every_link_shared_with_the_team_including_your_own(client, ana, bob):
    team = create_team(client, ana, members=["bob@example.com"])
    anas = create_link(client, ana, "https://ana.example")
    bobs = create_link(client, bob, "https://bob.example")
    direct_only = create_link(client, ana, "https://direct.example")
    share(client, ana, anas["id"], team_id=team["id"], permission="view")
    share(client, bob, bobs["id"], team_id=team["id"], permission="edit")
    share(client, ana, direct_only["id"], email="bob@example.com", permission="edit")

    response = client.get(f"/api/links?scope=team&team_id={team['id']}", headers=bob)

    assert ids(response) == [bobs["id"], anas["id"]]
    assert [link["permission"] for link in response.json()] == ["owner", "view"]


def test_team_shows_the_callers_highest_permission(client, ana, bob):
    team = create_team(client, ana, members=["bob@example.com"])
    link = create_link(client, ana, "https://x.example")
    share(client, ana, link["id"], team_id=team["id"], permission="view")
    share(client, ana, link["id"], email="bob@example.com", permission="edit")

    response = client.get(f"/api/links?scope=team&team_id={team['id']}", headers=bob)

    assert response.json()[0]["permission"] == "edit"


def test_team_is_members_only(client, ana, bob):
    team = create_team(client, ana)

    response = client.get(f"/api/links?scope=team&team_id={team['id']}", headers=bob)

    assert response.status_code == 404
    assert response.json() == {"detail": "Team not found"}


@pytest.mark.parametrize("team_id", ["0", "-1", "2147483648", "999999999"])
def test_team_missing_is_404(client, ana, team_id):
    assert client.get(f"/api/links?scope=team&team_id={team_id}", headers=ana).status_code == 404


def test_team_needs_team_id(client, ana):
    response = client.get("/api/links?scope=team", headers=ana)

    assert response.status_code == 422
    assert response.json()["errors"][0]["msg"] == "team_id is required when scope is team"
