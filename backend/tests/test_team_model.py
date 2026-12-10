import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app.models import Team, TeamMember, User


def make_user(db, email):
    user = User(email=email)
    db.add(user)
    db.flush()
    return user


@pytest.fixture
def owner(db):
    return make_user(db, "owner@example.com")


def make_team(db, owner, name="Study group"):
    team = Team(name=name, owner=owner)
    team.memberships.append(TeamMember(user=owner))
    db.add(team)
    db.flush()
    db.refresh(team)
    return team


def member_count(db, team_id):
    return db.scalar(select(func.count()).select_from(TeamMember).where(TeamMember.team_id == team_id))


def test_new_team_has_its_owner_as_member(db, owner):
    team = make_team(db, owner)

    assert team.id is not None
    assert team.created_at is not None
    assert team.owner_id == owner.id
    assert team.members == [owner]


def test_members_are_ordered_by_email(db, owner):
    team = make_team(db, owner)
    zed = make_user(db, "zed@example.com")
    amy = make_user(db, "amy@example.com")
    db.add_all([TeamMember(team=team, user=zed), TeamMember(team=team, user=amy)])
    db.flush()
    db.refresh(team)

    assert [user.email for user in team.members] == ["amy@example.com", "owner@example.com", "zed@example.com"]


def test_same_owner_cannot_reuse_a_name_ignoring_case(db, owner):
    make_team(db, owner, "Study group")
    db.add(Team(name="STUDY GROUP", owner=owner))
    with pytest.raises(IntegrityError, match="uq_teams_owner_lower_name"):
        db.flush()


def test_other_owners_may_reuse_a_name(db, owner):
    make_team(db, owner, "Study group")
    other = make_team(db, make_user(db, "other@example.com"), "Study group")
    assert other.id is not None


def test_a_user_is_a_member_only_once(db, owner):
    team = make_team(db, owner)
    db.add(TeamMember(team_id=team.id, user_id=owner.id))
    with pytest.raises(IntegrityError):
        db.flush()


def test_team_needs_an_owner(db):
    db.add(Team(name="Orphans"))
    with pytest.raises(IntegrityError):
        db.flush()


def test_deleting_a_team_removes_its_memberships(db, owner):
    team = make_team(db, owner)
    team_id = team.id
    db.execute(delete(Team).where(Team.id == team_id))

    assert member_count(db, team_id) == 0


def test_deleting_the_owner_removes_the_team(db, owner):
    team = make_team(db, owner)
    team_id = team.id
    db.execute(delete(User).where(User.id == owner.id))

    assert db.scalar(select(Team).where(Team.id == team_id)) is None
    assert member_count(db, team_id) == 0


def test_deleting_a_member_removes_only_their_membership(db, owner):
    team = make_team(db, owner)
    bob = make_user(db, "bob@example.com")
    db.add(TeamMember(team=team, user=bob))
    db.flush()
    db.execute(delete(User).where(User.id == bob.id))

    assert member_count(db, team.id) == 1
