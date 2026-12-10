from datetime import UTC, datetime

import pytest

from app.models import Link
from app.services.users import get_or_create_user


@pytest.fixture
def link(client, ana):
    response = client.post("/api/links", json={"url": "https://example.com", "title": "Example"}, headers=ana)
    assert response.status_code == 201
    return response.json()


def patch(client, link_id, body, headers):
    return client.patch(f"/api/links/{link_id}", json=body, headers=headers)


def test_update_url_only(client, link, ana):
    response = patch(client, link["id"], {"url": "  https://new.example/Path  "}, headers=ana)

    assert response.status_code == 200
    assert response.json()["url"] == "https://new.example/Path"
    assert response.json()["title"] == "Example"


def test_update_title_only(client, link, ana):
    response = patch(client, link["id"], {"title": "  New title "}, headers=ana)

    assert response.status_code == 200
    assert response.json()["title"] == "New title"
    assert response.json()["url"] == "https://example.com"


def test_update_both(client, link, ana):
    response = patch(client, link["id"], {"url": "https://new.example", "title": "New"}, headers=ana)

    assert response.status_code == 200
    assert (response.json()["url"], response.json()["title"]) == ("https://new.example", "New")


@pytest.mark.parametrize("title", [None, "", "   "])
def test_null_or_blank_title_clears_it(client, link, title, ana):
    response = patch(client, link["id"], {"title": title}, headers=ana)

    assert response.status_code == 200
    assert response.json()["title"] is None
    assert response.json()["url"] == "https://example.com"


def test_change_is_saved(client, link, ana):
    patch(client, link["id"], {"title": "Saved"}, headers=ana)

    assert client.get(f"/api/links/{link['id']}", headers=ana).json()["title"] == "Saved"


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"status": "ready"},
        {"url": None},
        {"url": "ftp://example.com"},
        {"url": "https://"},
        {"url": "  "},
        {"title": "a" * 501},
    ],
)
def test_invalid_body_is_422(client, link, body, ana):
    response = patch(client, link["id"], body, headers=ana)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"
    assert client.get(f"/api/links/{link['id']}", headers=ana).json() == link


def test_status_is_ignored(client, link, ana):
    response = patch(client, link["id"], {"title": "New", "status": "ready"}, headers=ana)

    assert response.status_code == 200
    assert response.json()["status"] == "pending"


def test_update_moves_updated_at_and_keeps_created_at(client, db, ana):
    # The test runs in one transaction where now() is constant, so start in the past.
    past = datetime(2020, 1, 1, tzinfo=UTC)
    ana_user, _ = get_or_create_user(db, "ana@example.com")
    old = Link(url="https://example.com", owner=ana_user, created_at=past, updated_at=past)
    db.add(old)
    db.flush()

    response = patch(client, old.id, {"title": "New"}, headers=ana)

    body = response.json()
    assert datetime.fromisoformat(body["updated_at"]) > past
    assert datetime.fromisoformat(body["created_at"]) == past


def test_another_users_link_is_404_and_unchanged(client, link, ana, bob):
    response = patch(client, link["id"], {"title": "Mine now"}, headers=bob)

    assert response.status_code == 404
    assert response.json() == {"detail": "Link not found"}
    assert client.get(f"/api/links/{link['id']}", headers=ana).json()["title"] == "Example"


def test_missing_link_is_404(client, ana):
    assert patch(client, 2147483647, {"title": "x"}, headers=ana).status_code == 404


def test_out_of_range_id_is_404(client, ana):
    assert patch(client, 2147483648, {"title": "x"}, headers=ana).status_code == 404


def test_non_integer_id_is_422(client, ana):
    assert patch(client, "abc", {"title": "x"}, headers=ana).status_code == 422


def test_update_without_token_is_401(client, link):
    assert patch(client, link["id"], {"title": "x"}, headers={}).status_code == 401
