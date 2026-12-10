"""services/access.py and the permission rules on GET, PATCH and DELETE /api/links/{id}."""

import pytest
from sqlalchemy import select

from app.models import Link, LinkShare, Team, TeamMember, User
from app.services.access import at_least, get_link_with_permission, get_permission, permissions_for


def user(db, email):
    return db.scalar(select(User).where(User.email == email))


@pytest.fixture
def people(db, ana, bob, headers_for):
    """Ana owns a link; Bob and Carol are other users. Returns (ana, bob, carol, link)."""
    carol_headers = headers_for("carol@example.com")
    a, b, c = (user(db, e) for e in ("ana@example.com", "bob@example.com", "carol@example.com"))
    link = Link(url="https://example.com", title="Shared", owner=a)
    db.add(link)
    db.flush()
    return a, b, c, link, carol_headers


def make_team(db, owner, *members, name="Study group"):
    team = Team(name=name, owner=owner)
    team.memberships.append(TeamMember(user=owner))
    for member in members:
        team.memberships.append(TeamMember(user=member))
    db.add(team)
    db.flush()
    return team


def share(db, link, permission, user=None, team=None):
    db.add(
        LinkShare(
            link_id=link.id,
            user_id=user.id if user else None,
            team_id=team.id if team else None,
            permission=permission,
        )
    )
    db.flush()


# --- the service -----------------------------------------------------------------------------


def test_at_least():
    assert at_least("owner", "edit")
    assert at_least("edit", "edit")
    assert at_least("edit", "view")
    assert not at_least("view", "edit")
    assert not at_least("edit", "owner")
    assert not at_least(None, "view")


def test_owner(db, people):
    ana, _, _, link, _ = people
    assert get_permission(db, ana, link) == "owner"


def test_no_share_means_no_access(db, people):
    _, bob, _, link, _ = people
    assert get_permission(db, bob, link) is None
    assert get_link_with_permission(db, bob, link.id) is None


@pytest.mark.parametrize("permission", ["view", "edit"])
def test_direct_share(db, people, permission):
    _, bob, carol, link, _ = people
    share(db, link, permission, user=bob)

    assert get_permission(db, bob, link) == permission
    assert get_permission(db, carol, link) is None


@pytest.mark.parametrize("permission", ["view", "edit"])
def test_team_share_reaches_every_member(db, people, permission):
    ana, bob, carol, link, _ = people
    team = make_team(db, ana, bob)
    share(db, link, permission, team=team)

    assert get_permission(db, bob, link) == permission
    assert get_permission(db, carol, link) is None


@pytest.mark.parametrize(
    ("direct", "through_team", "expected"),
    [("view", "edit", "edit"), ("edit", "view", "edit"), ("view", "view", "view")],
)
def test_overlapping_shares_give_the_highest(db, people, direct, through_team, expected):
    ana, bob, _, link, _ = people
    share(db, link, direct, user=bob)
    share(db, link, through_team, team=make_team(db, ana, bob))

    assert get_permission(db, bob, link) == expected


def test_two_teams_give_the_highest(db, people):
    ana, bob, carol, link, _ = people
    share(db, link, "view", team=make_team(db, ana, bob, name="One"))
    share(db, link, "edit", team=make_team(db, carol, bob, name="Two"))

    assert get_permission(db, bob, link) == "edit"


def test_owner_wins_over_a_share_to_their_own_team(db, people):
    ana, bob, _, link, _ = people
    share(db, link, "view", team=make_team(db, ana, bob))

    assert get_permission(db, ana, link) == "owner"


def test_leaving_the_team_loses_access(db, people):
    ana, bob, _, link, _ = people
    team = make_team(db, ana, bob)
    share(db, link, "edit", team=team)
    db.delete(db.get(TeamMember, (team.id, bob.id)))
    db.flush()

    assert get_permission(db, bob, link) is None


def test_deleting_the_team_loses_access(db, people):
    ana, bob, _, link, _ = people
    team = make_team(db, ana, bob)
    share(db, link, "edit", team=team)
    db.delete(team)
    db.flush()

    assert get_permission(db, bob, link) is None


def test_permissions_for_a_batch(db, people):
    ana, bob, _, link, _ = people
    other = Link(url="https://other.example", owner=ana)
    own = Link(url="https://bob.example", owner=bob)
    db.add_all([other, own])
    db.flush()
    share(db, link, "view", user=bob)

    assert permissions_for(db, bob, [link, other, own]) == {link.id: "view", other.id: None, own.id: "owner"}


@pytest.mark.parametrize("link_id", [0, -1, 2**31])
def test_out_of_range_id(db, people, link_id):
    ana, *_ = people
    assert get_link_with_permission(db, ana, link_id) is None


# --- the link endpoints ----------------------------------------------------------------------


def test_view_can_read_but_not_edit_or_delete(client, db, people, bob):
    _, b, _, link, _ = people
    share(db, link, "view", user=b)

    assert client.get(f"/api/links/{link.id}", headers=bob).status_code == 200

    response = client.patch(f"/api/links/{link.id}", json={"title": "Mine now"}, headers=bob)
    assert response.status_code == 403
    assert response.json() == {"detail": "You can only view this link"}

    response = client.delete(f"/api/links/{link.id}", headers=bob)
    assert response.status_code == 403
    assert response.json() == {"detail": "Only the owner can delete this link"}


def test_edit_through_a_team_can_edit_but_not_delete(client, db, people):
    ana, _, carol, link, carol_headers = people
    share(db, link, "edit", team=make_team(db, ana, carol))

    response = client.patch(f"/api/links/{link.id}", json={"title": "Fixed"}, headers=carol_headers)
    assert response.status_code == 200
    assert response.json()["title"] == "Fixed"
    assert response.json()["owner_id"] == ana.id

    assert client.delete(f"/api/links/{link.id}", headers=carol_headers).status_code == 403


def test_no_access_is_404_on_every_method(client, people, bob):
    *_, link, _ = people
    for method in ("get", "delete"):
        response = getattr(client, method)(f"/api/links/{link.id}", headers=bob)
        assert response.status_code == 404
        assert response.json() == {"detail": "Link not found"}
    assert client.patch(f"/api/links/{link.id}", json={"title": "x"}, headers=bob).status_code == 404


def test_leaving_the_team_gives_404(client, db, people, bob):
    ana, b, _, link, _ = people
    team = make_team(db, ana, b)
    share(db, link, "view", team=team)
    assert client.get(f"/api/links/{link.id}", headers=bob).status_code == 200

    assert client.delete(f"/api/teams/{team.id}/members/{b.id}", headers=bob).status_code == 204

    assert client.get(f"/api/links/{link.id}", headers=bob).status_code == 404


def test_owner_can_still_do_everything(client, people, ana):
    *_, link, _ = people
    assert client.patch(f"/api/links/{link.id}", json={"title": "New"}, headers=ana).status_code == 200
    assert client.delete(f"/api/links/{link.id}", headers=ana).status_code == 204
