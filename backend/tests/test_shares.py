"""POST, GET, PATCH and DELETE /api/links/{id}/shares."""

import pytest


def create_link(client, headers, url="https://example.com"):
    response = client.post("/api/links", json={"url": url}, headers=headers)
    assert response.status_code == 201
    return response.json()


def create_team(client, headers, name="Study group", members=()):
    response = client.post("/api/teams", json={"name": name}, headers=headers)
    assert response.status_code == 201
    team = response.json()
    for email in members:
        assert client.post(f"/api/teams/{team['id']}/members", json={"email": email}, headers=headers).status_code == 201
    return team


def share(client, headers, link_id, **body):
    return client.post(f"/api/links/{link_id}/shares", json=body, headers=headers)


@pytest.fixture
def link(client, ana):
    return create_link(client, ana)


# --- create: a person -----------------------------------------------------------------------


def test_share_with_a_person(client, ana, bob, link):
    response = share(client, ana, link["id"], email=" Bob@Example.com ", permission="view")

    assert response.status_code == 201
    body = response.json()
    assert body["link_id"] == link["id"]
    assert body["permission"] == "view"
    assert body["user"]["email"] == "bob@example.com"
    assert body["team"] is None
    assert body["created_at"]


def test_share_with_a_new_email_creates_the_user(client, ana, link):
    response = share(client, ana, link["id"], email="new.person@example.com", permission="edit")
    assert response.status_code == 201

    signed_in = client.post("/api/session", json={"email": "new.person@example.com"})
    assert signed_in.status_code == 200  # the user already existed
    assert signed_in.json()["user"]["id"] == response.json()["user"]["id"]


def test_share_with_yourself_is_400(client, ana, link):
    response = share(client, ana, link["id"], email="ANA@example.com", permission="view")

    assert response.status_code == 400
    assert response.json() == {"detail": "You cannot share a link with yourself"}


def test_share_twice_with_a_person_is_409(client, ana, bob, link):
    share(client, ana, link["id"], email="bob@example.com", permission="view")

    response = share(client, ana, link["id"], email="bob@example.com", permission="edit")

    assert response.status_code == 409
    assert response.json() == {"detail": "Already shared with this user"}


# --- create: a team -------------------------------------------------------------------------


def test_share_with_a_team(client, ana, link):
    team = create_team(client, ana)

    response = share(client, ana, link["id"], team_id=team["id"], permission="edit")

    assert response.status_code == 201
    assert response.json()["team"] == {"id": team["id"], "name": "Study group"}
    assert response.json()["user"] is None


def test_share_twice_with_a_team_is_409(client, ana, link):
    team = create_team(client, ana)
    share(client, ana, link["id"], team_id=team["id"], permission="view")

    response = share(client, ana, link["id"], team_id=team["id"], permission="view")

    assert response.status_code == 409
    assert response.json() == {"detail": "Already shared with this team"}


def test_share_with_a_team_you_are_not_in_is_404(client, ana, bob, link):
    team = create_team(client, bob, name="Bob's team")

    response = share(client, ana, link["id"], team_id=team["id"], permission="view")

    assert response.status_code == 404
    assert response.json() == {"detail": "Team not found"}


@pytest.mark.parametrize("team_id", [0, -1, 2**31, 999999999])
def test_share_with_a_missing_team_is_404(client, ana, link, team_id):
    assert share(client, ana, link["id"], team_id=team_id, permission="view").status_code == 404


def test_a_member_who_is_not_the_team_owner_may_share_with_it(client, ana, bob):
    team = create_team(client, bob, members=["ana@example.com"])
    link = create_link(client, ana)

    assert share(client, ana, link["id"], team_id=team["id"], permission="view").status_code == 201


def test_a_person_and_a_team_can_both_have_a_share(client, ana, link):
    team = create_team(client, ana)
    assert share(client, ana, link["id"], email="bob@example.com", permission="view").status_code == 201
    assert share(client, ana, link["id"], team_id=team["id"], permission="view").status_code == 201


# --- create: validation ---------------------------------------------------------------------


@pytest.mark.parametrize(
    "body",
    [
        {"permission": "view"},
        {"email": "bob@example.com", "team_id": 1, "permission": "view"},
        {"email": "bob@example.com"},
        {"email": "bob@example.com", "permission": "owner"},
        {"email": "bob@example.com", "permission": "VIEW"},
        {"email": "not-an-email", "permission": "view"},
        {"email": None, "team_id": None, "permission": "view"},
        {"team_id": "abc", "permission": "view"},
    ],
)
def test_invalid_body_is_422(client, ana, link, body):
    response = client.post(f"/api/links/{link['id']}/shares", json=body, headers=ana)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


# --- who may share --------------------------------------------------------------------------


@pytest.mark.parametrize("permission", ["view", "edit"])
def test_recipients_cannot_share_list_change_or_revoke(client, ana, bob, link, permission):
    created = share(client, ana, link["id"], email="bob@example.com", permission=permission).json()
    base = f"/api/links/{link['id']}/shares"

    responses = [
        client.post(base, json={"email": "carol@example.com", "permission": "view"}, headers=bob),
        client.get(base, headers=bob),
        client.patch(f"{base}/{created['id']}", json={"permission": "edit"}, headers=bob),
        client.delete(f"{base}/{created['id']}", headers=bob),
    ]

    for response in responses:
        assert response.status_code == 403
        assert response.json() == {"detail": "Only the owner can share this link"}


def test_strangers_get_404(client, ana, bob, link):
    base = f"/api/links/{link['id']}/shares"

    for response in [
        client.post(base, json={"email": "carol@example.com", "permission": "view"}, headers=bob),
        client.get(base, headers=bob),
        client.patch(f"{base}/1", json={"permission": "edit"}, headers=bob),
        client.delete(f"{base}/1", headers=bob),
    ]:
        assert response.status_code == 404
        assert response.json() == {"detail": "Link not found"}


def test_without_a_token_is_401(client, link):
    assert client.get(f"/api/links/{link['id']}/shares").status_code == 401


# --- list, change, revoke -------------------------------------------------------------------


def test_list_shares_oldest_first(client, ana, link):
    team = create_team(client, ana)
    first = share(client, ana, link["id"], email="bob@example.com", permission="view").json()
    second = share(client, ana, link["id"], team_id=team["id"], permission="edit").json()

    response = client.get(f"/api/links/{link['id']}/shares", headers=ana)

    assert response.status_code == 200
    assert response.json() == [first, second]


def test_list_is_empty_when_not_shared(client, ana, link):
    assert client.get(f"/api/links/{link['id']}/shares", headers=ana).json() == []


def test_change_permission(client, ana, bob, link):
    created = share(client, ana, link["id"], email="bob@example.com", permission="view").json()
    assert client.patch(f"/api/links/{link['id']}", json={"title": "x"}, headers=bob).status_code == 403

    response = client.patch(f"/api/links/{link['id']}/shares/{created['id']}", json={"permission": "edit"}, headers=ana)

    assert response.status_code == 200
    assert response.json() == {**created, "permission": "edit"}
    assert client.patch(f"/api/links/{link['id']}", json={"title": "x"}, headers=bob).status_code == 200


@pytest.mark.parametrize("body", [{}, {"permission": "owner"}, {"permission": None}])
def test_change_permission_needs_view_or_edit(client, ana, link, body):
    created = share(client, ana, link["id"], email="bob@example.com", permission="view").json()

    response = client.patch(f"/api/links/{link['id']}/shares/{created['id']}", json=body, headers=ana)

    assert response.status_code == 422


def test_revoke_removes_access(client, ana, bob, link):
    created = share(client, ana, link["id"], email="bob@example.com", permission="view").json()
    assert client.get(f"/api/links/{link['id']}", headers=bob).status_code == 200

    response = client.delete(f"/api/links/{link['id']}/shares/{created['id']}", headers=ana)

    assert response.status_code == 204
    assert client.get(f"/api/links/{link['id']}", headers=bob).status_code == 404
    assert client.get(f"/api/links/{link['id']}/shares", headers=ana).json() == []


def test_a_share_of_another_link_is_404(client, ana, link):
    other = create_link(client, ana, "https://other.example")
    created = share(client, ana, other["id"], email="bob@example.com", permission="view").json()

    for response in [
        client.patch(f"/api/links/{link['id']}/shares/{created['id']}", json={"permission": "edit"}, headers=ana),
        client.delete(f"/api/links/{link['id']}/shares/{created['id']}", headers=ana),
    ]:
        assert response.status_code == 404
        assert response.json() == {"detail": "Share not found"}


@pytest.mark.parametrize("share_id", ["0", "-1", "2147483648", "999999999"])
def test_missing_share_is_404(client, ana, link, share_id):
    response = client.delete(f"/api/links/{link['id']}/shares/{share_id}", headers=ana)
    assert response.status_code == 404


def test_deleting_the_link_removes_its_shares(client, ana, bob, link):
    share(client, ana, link["id"], email="bob@example.com", permission="view")

    assert client.delete(f"/api/links/{link['id']}", headers=ana).status_code == 204
    assert client.get(f"/api/links/{link['id']}/shares", headers=ana).status_code == 404
