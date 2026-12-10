import pytest
from sqlalchemy import func, select

from app.models import TeamMember, User


@pytest.fixture
def team(client, ana):
    return client.post("/api/teams", json={"name": "Study group"}, headers=ana).json()


@pytest.fixture
def bob_member(db, team, bob):
    """Bob joins Ana's team as a plain member."""
    bob_user = db.scalar(select(User).where(User.email == "bob@example.com"))
    db.add(TeamMember(team_id=team["id"], user_id=bob_user.id))
    db.commit()
    return bob


def rename(client, headers, team_id, name):
    return client.patch(f"/api/teams/{team_id}", json={"name": name}, headers=headers)


def team_names(client, headers):
    return [team["name"] for team in client.get("/api/teams", headers=headers).json()]


# --- rename ---


def test_owner_renames_the_team(client, ana, team):
    response = rename(client, ana, team["id"], "  Reading club ")

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Reading club"
    assert {k: body[k] for k in ("id", "owner_id", "created_at", "members")} == {
        k: team[k] for k in ("id", "owner_id", "created_at", "members")
    }
    assert team_names(client, ana) == ["Reading club"]


def test_rename_to_a_change_of_case_is_allowed(client, ana, team):
    assert rename(client, ana, team["id"], "STUDY GROUP").json()["name"] == "STUDY GROUP"


def test_rename_to_another_of_my_team_names_is_a_conflict(client, ana, team):
    client.post("/api/teams", json={"name": "Reading club"}, headers=ana)

    response = rename(client, ana, team["id"], "reading CLUB")

    assert response.status_code == 409
    assert response.json() == {"detail": "You already have a team with this name"}
    assert sorted(team_names(client, ana)) == ["Reading club", "Study group"]


@pytest.mark.parametrize("body", [{}, {"name": None}, {"name": "  "}, {"name": "x" * 101}])
def test_rename_with_an_invalid_name_is_rejected(client, ana, team, body):
    assert client.patch(f"/api/teams/{team['id']}", json=body, headers=ana).status_code == 422


def test_member_cannot_rename(client, ana, team, bob_member):
    response = rename(client, bob_member, team["id"], "Bob's now")

    assert response.status_code == 403
    assert response.json() == {"detail": "Only the team owner can do this"}
    assert team_names(client, ana) == ["Study group"]


def test_non_member_gets_404_on_rename(client, ana, bob, team):
    response = rename(client, bob, team["id"], "Mine")

    assert response.status_code == 404
    assert response.json() == {"detail": "Team not found"}
    assert team_names(client, ana) == ["Study group"]


@pytest.mark.parametrize("team_id", ["0", "-1", "2147483648", "99999999999"])
def test_out_of_range_id_is_not_found(client, ana, team_id):
    assert rename(client, ana, team_id, "x").status_code == 404
    assert client.delete(f"/api/teams/{team_id}", headers=ana).status_code == 404


def test_non_integer_id_is_a_validation_error(client, ana):
    assert rename(client, ana, "abc", "x").status_code == 422
    assert client.delete("/api/teams/abc", headers=ana).status_code == 422


# --- delete ---


def test_owner_deletes_the_team_and_its_memberships(client, db, ana, team, bob_member):
    response = client.delete(f"/api/teams/{team['id']}", headers=ana)

    assert response.status_code == 204
    assert response.content == b""
    assert team_names(client, ana) == []
    assert team_names(client, bob_member) == []
    count = db.scalar(select(func.count()).select_from(TeamMember).where(TeamMember.team_id == team["id"]))
    assert count == 0


def test_deleting_twice_is_not_found(client, ana, team):
    client.delete(f"/api/teams/{team['id']}", headers=ana)
    assert client.delete(f"/api/teams/{team['id']}", headers=ana).status_code == 404


def test_member_cannot_delete(client, ana, team, bob_member):
    assert client.delete(f"/api/teams/{team['id']}", headers=bob_member).status_code == 403
    assert team_names(client, ana) == ["Study group"]


def test_non_member_gets_404_on_delete(client, ana, bob, team):
    assert client.delete(f"/api/teams/{team['id']}", headers=bob).status_code == 404
    assert team_names(client, ana) == ["Study group"]


def test_rename_and_delete_require_a_token(client, team):
    assert rename(client, {}, team["id"], "x").status_code == 401
    assert client.delete(f"/api/teams/{team['id']}").status_code == 401
