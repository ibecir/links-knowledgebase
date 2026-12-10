import pytest


def create(client, headers, name="Study group"):
    return client.post("/api/teams", json={"name": name}, headers=headers)


def emails(team):
    return [member["email"] for member in team["members"]]


def test_create_team(client, ana):
    response = create(client, ana, "  Study group  ")

    assert response.status_code == 201
    team = response.json()
    assert set(team) == {"id", "name", "owner_id", "created_at", "members"}
    assert team["name"] == "Study group"
    assert team["members"] == [{"id": team["owner_id"], "email": "ana@example.com"}]


@pytest.mark.parametrize("body", [{}, {"name": None}, {"name": ""}, {"name": "   "}, {"name": "x" * 101}, {"name": 5}])
def test_invalid_name_is_rejected(client, ana, body):
    response = client.post("/api/teams", json=body, headers=ana)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_name_of_100_characters_is_accepted(client, ana):
    assert create(client, ana, "x" * 100).status_code == 201


def test_same_owner_cannot_reuse_a_name_ignoring_case(client, ana):
    create(client, ana, "Study group")
    response = create(client, ana, " study GROUP ")

    assert response.status_code == 409
    assert response.json() == {"detail": "You already have a team with this name"}


def test_other_users_may_reuse_a_name(client, ana, bob):
    create(client, ana, "Study group")
    assert create(client, bob, "Study group").status_code == 201


def test_list_returns_my_teams_newest_first(client, ana):
    first = create(client, ana, "First").json()
    second = create(client, ana, "Second").json()

    response = client.get("/api/teams", headers=ana)

    assert response.status_code == 200
    assert [team["id"] for team in response.json()] == [second["id"], first["id"]]
    assert response.json()[0] == second


def test_list_excludes_teams_i_do_not_belong_to(client, ana, bob):
    create(client, ana, "Ana's team")

    response = client.get("/api/teams", headers=bob)

    assert response.status_code == 200
    assert response.json() == []


def test_list_includes_teams_i_am_a_member_of(client, db, ana, bob):
    from app.models import TeamMember, User

    team = create(client, ana).json()
    bob_user = db.query(User).filter_by(email="bob@example.com").one()
    db.add(TeamMember(team_id=team["id"], user_id=bob_user.id))
    db.commit()

    teams = client.get("/api/teams", headers=bob).json()

    assert [t["id"] for t in teams] == [team["id"]]
    assert emails(teams[0]) == ["ana@example.com", "bob@example.com"]


@pytest.mark.parametrize("method", ["get", "post"])
def test_teams_require_a_token(client, method):
    response = getattr(client, method)("/api/teams", **({"json": {"name": "x"}} if method == "post" else {}))

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
