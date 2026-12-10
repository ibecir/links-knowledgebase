import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app.models import Link, LinkShare, Team, TeamMember, User


def make_user(db, email):
    user = User(email=email)
    db.add(user)
    db.flush()
    return user


@pytest.fixture
def owner(db):
    return make_user(db, "owner@example.com")


@pytest.fixture
def bob(db):
    return make_user(db, "bob@example.com")


@pytest.fixture
def link(db, owner):
    link = Link(url="https://example.com", owner=owner)
    db.add(link)
    db.flush()
    return link


@pytest.fixture
def team(db, owner):
    team = Team(name="Study group", owner=owner)
    team.memberships.append(TeamMember(user=owner))
    db.add(team)
    db.flush()
    return team


def share_count(db, **where):
    query = select(func.count()).select_from(LinkShare)
    for column, value in where.items():
        query = query.where(getattr(LinkShare, column) == value)
    return db.scalar(query)


def test_share_with_a_user(db, link, bob):
    share = LinkShare(link_id=link.id, user_id=bob.id, permission="view")
    db.add(share)
    db.flush()
    db.refresh(share)

    assert share.id is not None
    assert share.created_at is not None
    assert share.user == bob
    assert share.team is None


def test_share_with_a_team(db, link, team):
    share = LinkShare(link_id=link.id, team_id=team.id, permission="edit")
    db.add(share)
    db.flush()

    assert share.team == team


def test_share_needs_exactly_one_target(db, link, bob, team):
    db.add(LinkShare(link_id=link.id, user_id=bob.id, team_id=team.id, permission="view"))
    with pytest.raises(IntegrityError, match="ck_link_shares_one_target"):
        db.flush()


def test_share_needs_a_target(db, link):
    db.add(LinkShare(link_id=link.id, permission="view"))
    with pytest.raises(IntegrityError, match="ck_link_shares_one_target"):
        db.flush()


@pytest.mark.parametrize("permission", ["owner", "admin", "VIEW", ""])
def test_permission_is_view_or_edit(db, link, bob, permission):
    db.add(LinkShare(link_id=link.id, user_id=bob.id, permission=permission))
    with pytest.raises(IntegrityError, match="ck_link_shares_permission"):
        db.flush()


def test_a_user_gets_one_share_per_link(db, link, bob):
    db.add(LinkShare(link_id=link.id, user_id=bob.id, permission="view"))
    db.flush()
    db.add(LinkShare(link_id=link.id, user_id=bob.id, permission="edit"))
    with pytest.raises(IntegrityError, match="uq_link_shares_link_user"):
        db.flush()


def test_a_team_gets_one_share_per_link(db, link, team):
    db.add(LinkShare(link_id=link.id, team_id=team.id, permission="view"))
    db.flush()
    db.add(LinkShare(link_id=link.id, team_id=team.id, permission="edit"))
    with pytest.raises(IntegrityError, match="uq_link_shares_link_team"):
        db.flush()


def test_a_user_and_a_team_can_both_have_a_share(db, link, bob, team):
    db.add_all(
        [
            LinkShare(link_id=link.id, user_id=bob.id, permission="view"),
            LinkShare(link_id=link.id, team_id=team.id, permission="view"),
        ]
    )
    db.flush()

    assert share_count(db, link_id=link.id) == 2


@pytest.mark.parametrize("target", ["link", "user", "team"])
def test_deleting_the_link_user_or_team_removes_its_shares(db, link, bob, team, target):
    db.add_all(
        [
            LinkShare(link_id=link.id, user_id=bob.id, permission="view"),
            LinkShare(link_id=link.id, team_id=team.id, permission="view"),
        ]
    )
    db.flush()
    model, row, column, expected = {
        "link": (Link, link, "link_id", 0),
        "user": (User, bob, "user_id", 0),
        "team": (Team, team, "team_id", 0),
    }[target]
    row_id = row.id

    db.execute(delete(model).where(model.id == row_id))

    assert share_count(db, **{column: row_id}) == expected
    if target != "link":
        assert share_count(db, link_id=link.id) == 1
