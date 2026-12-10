from datetime import UTC, datetime

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.models import Link, User


@pytest.fixture
def owner(db):
    user = User(email="owner@example.com")
    db.add(user)
    db.flush()
    return user


def test_new_link_defaults(db, owner):
    link = Link(url="https://example.com", owner=owner)
    db.add(link)
    db.flush()
    db.refresh(link)

    assert link.status == "pending"
    assert link.title is None
    assert link.created_at is not None
    assert link.updated_at is not None
    assert owner.links == [link]


def test_status_other_than_pending_is_rejected(db, owner):
    db.add(Link(url="https://example.com", status="ready", owner=owner))
    with pytest.raises(IntegrityError, match="ck_links_status"):
        db.flush()


def test_link_needs_an_owner(db):
    db.add(Link(url="https://example.com"))
    with pytest.raises(IntegrityError):
        db.flush()


def test_link_needs_an_existing_owner(db):
    db.add(Link(url="https://example.com", owner_id=-1))
    with pytest.raises(IntegrityError):
        db.flush()


def test_update_moves_updated_at_forward(db, owner):
    # The whole test runs in one transaction, where now() does not change,
    # so start from timestamps in the past.
    past = datetime(2020, 1, 1, tzinfo=UTC)
    link = Link(url="https://example.com", owner=owner, created_at=past, updated_at=past)
    db.add(link)
    db.flush()

    link.title = "Example"
    db.flush()
    db.refresh(link)

    assert link.updated_at > past
    assert link.created_at == past


def test_deleting_the_owner_deletes_their_links(db, owner):
    db.add_all([Link(url="https://a.example", owner=owner), Link(url="https://b.example", owner=owner)])
    db.flush()
    owner_id = owner.id

    db.delete(owner)
    db.flush()

    remaining = db.scalar(select(func.count()).select_from(Link).where(Link.owner_id == owner_id))
    assert remaining == 0


def test_same_owner_may_save_the_same_url_twice(db, owner):
    db.add_all([Link(url="https://example.com", owner=owner), Link(url="https://example.com", owner=owner)])
    db.flush()

    assert len(owner.links) == 2
