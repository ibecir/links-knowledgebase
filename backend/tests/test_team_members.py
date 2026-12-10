import pytest
from sqlalchemy import select

from app.models import User


@pytest.fixture
def team(client, ana):
    return client.post("/api/teams", json={"name": "Study group"}, headers=ana).json()


def user_id(db, email):
    return db.scalar(select(User.id).where(User.email == email))


def add(client, headers, team_id, email):
    return client.post(f"/api/teams/{team_id}/members", json={"email": email}, headers=headers)


def remove(client, headers, team_id, member_id):
    return client.delete(f"/api/teams/{team_id}/members/{member_id}", headers=headers)


def member_emails(client, headers):
    teams = client.get("/api/teams", headers=headers).json()
    return [member["email"] for member in teams[0]["members"]] if teams else None


# --- add ---


def test_owner_adds_an_existing_user(client, db, ana, bob, team):
    response = add(client, ana, team["id"], "  Bob@Example.COM ")

    assert response.status_code == 201
    assert response.json() == {"id": user_id(db, "bob@example.com"), "email": "bob@example.com"}
    assert member_emails(client, ana) == ["ana@example.com", "bob@example.com"]
    assert member_emails(client, bob) == ["ana@example.com", "bob@example.com"]


def test_adding_an_unknown_email_creates_the_user(client, db, ana, team):
    assert user_id(db, "new.person@example.com") is None

    response = add(client, ana, team["id"], "new.person@example.com")

    assert response.status_code == 201
    assert response.json()["id"] == user_id(db, "new.person@example.com")


def test_adding_a_member_twice_is_a_conflict(client, ana, bob, team):
    add(client, ana, team["id"], "bob@example.com")

    response = add(client, ana, team["id"], "BOB@example.com")

    assert response.status_code == 409
    assert response.json() == {"detail": "Already a member"}


def test_adding_the_owner_is_a_conflict(client, ana, team):
    assert add(client, ana, team["id"], "ana@example.com").status_code == 409


@pytest.mark.parametrize("body", [{}, {"email": None}, {"email": "not-an-email"}, {"email": "a@b"}, {"email": "  "}])
def test_invalid_email_is_rejected(client, db, ana, team, body):
    response = client.post(f"/api/teams/{team['id']}/members", json=body, headers=ana)

    assert response.status_code == 422
    assert member_emails(client, ana) == ["ana@example.com"]


def test_member_cannot_add_members(client, ana, bob, team):
    add(client, ana, team["id"], "bob@example.com")

    response = add(client, bob, team["id"], "carol@example.com")

    assert response.status_code == 403
    assert response.json() == {"detail": "Only the team owner can do this"}
    assert member_emails(client, ana) == ["ana@example.com", "bob@example.com"]


def test_non_member_gets_404_when_adding(client, ana, bob, team):
    response = add(client, bob, team["id"], "bob@example.com")

    assert response.status_code == 404
    assert response.json() == {"detail": "Team not found"}
    assert member_emails(client, ana) == ["ana@example.com"]


# --- remove and leave ---


@pytest.fixture
def bob_in_team(client, ana, bob, team):
    add(client, ana, team["id"], "bob@example.com")
    return bob


def test_owner_removes_a_member(client, db, ana, bob_in_team, team):
    response = remove(client, ana, team["id"], user_id(db, "bob@example.com"))

    assert response.status_code == 204
    assert response.content == b""
    assert member_emails(client, ana) == ["ana@example.com"]
    assert client.get("/api/teams", headers=bob_in_team).json() == []


def test_member_leaves(client, db, ana, bob_in_team, team):
    response = remove(client, bob_in_team, team["id"], user_id(db, "bob@example.com"))

    assert response.status_code == 204
    assert member_emails(client, ana) == ["ana@example.com"]
    assert remove(client, bob_in_team, team["id"], user_id(db, "bob@example.com")).status_code == 404


def test_owner_cannot_leave(client, db, ana, bob_in_team, team):
    response = remove(client, ana, team["id"], user_id(db, "ana@example.com"))

    assert response.status_code == 400
    assert response.json() == {"detail": "The owner cannot leave the team"}
    assert member_emails(client, ana) == ["ana@example.com", "bob@example.com"]


def test_member_cannot_remove_the_owner(client, db, ana, bob_in_team, team):
    response = remove(client, bob_in_team, team["id"], user_id(db, "ana@example.com"))

    assert response.status_code == 403
    assert member_emails(client, ana) == ["ana@example.com", "bob@example.com"]


def test_member_cannot_remove_another_member(client, db, ana, bob_in_team, team):
    add(client, ana, team["id"], "carol@example.com")

    response = remove(client, bob_in_team, team["id"], user_id(db, "carol@example.com"))

    assert response.status_code == 403
    assert member_emails(client, ana) == ["ana@example.com", "bob@example.com", "carol@example.com"]


def test_removing_a_non_member_is_not_found(client, db, ana, bob, team):
    response = remove(client, ana, team["id"], user_id(db, "bob@example.com"))

    assert response.status_code == 404
    assert response.json() == {"detail": "Member not found"}


@pytest.mark.parametrize("member_id", ["0", "-1", "2147483648", "99999999999"])
def test_out_of_range_user_id_is_not_found(client, ana, team, member_id):
    assert remove(client, ana, team["id"], member_id).status_code == 404


def test_non_member_gets_404_when_removing(client, db, ana, bob, team):
    response = remove(client, bob, team["id"], user_id(db, "ana@example.com"))

    assert response.status_code == 404
    assert response.json() == {"detail": "Team not found"}


def test_out_of_range_team_id_is_not_found(client, ana):
    assert add(client, ana, "2147483648", "bob@example.com").status_code == 404
    assert remove(client, ana, "2147483648", 1).status_code == 404


def test_member_endpoints_require_a_token(client, team):
    assert add(client, {}, team["id"], "bob@example.com").status_code == 401
    assert remove(client, {}, team["id"], 1).status_code == 401
