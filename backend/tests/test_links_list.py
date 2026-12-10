from datetime import UTC, datetime

import pytest

from app.models import Link
from app.services.users import get_or_create_user


def create(client, url, headers):
    response = client.post("/api/links", json={"url": url}, headers=headers)
    assert response.status_code == 201
    return response.json()


def urls(response):
    return [link["url"] for link in response.json()]


def test_empty_list(client, ana):
    response = client.get("/api/links", headers=ana)

    assert response.status_code == 200
    assert response.json() == []


def test_lists_only_the_callers_own_links(client, ana, bob):
    create(client, "https://ana.example", headers=ana)
    create(client, "https://bob.example", headers=bob)

    assert urls(client.get("/api/links", headers=ana)) == ["https://ana.example"]
    assert urls(client.get("/api/links", headers=bob)) == ["https://bob.example"]


def test_scope_mine_is_the_default(client, ana):
    create(client, "https://ana.example", headers=ana)

    explicit = client.get("/api/links?scope=mine", headers=ana)

    assert explicit.status_code == 200
    assert explicit.json() == client.get("/api/links", headers=ana).json()


def test_newest_first(client, db, ana):
    ana_user, _ = get_or_create_user(db, "ana@example.com")
    db.add_all(
        [
            Link(url="https://old.example", owner=ana_user, created_at=datetime(2024, 1, 1, tzinfo=UTC)),
            Link(url="https://new.example", owner=ana_user, created_at=datetime(2026, 1, 1, tzinfo=UTC)),
            Link(url="https://mid.example", owner=ana_user, created_at=datetime(2025, 1, 1, tzinfo=UTC)),
        ]
    )
    db.flush()

    assert urls(client.get("/api/links", headers=ana)) == [
        "https://new.example",
        "https://mid.example",
        "https://old.example",
    ]


def test_same_created_at_falls_back_to_newest_id(client, ana):
    # Inside the test transaction now() is constant, so all three share created_at.
    for name in ["a", "b", "c"]:
        create(client, f"https://{name}.example", headers=ana)

    assert urls(client.get("/api/links", headers=ana)) == ["https://c.example", "https://b.example", "https://a.example"]


def test_limit_and_offset(client, ana):
    for name in ["a", "b", "c", "d", "e"]:
        create(client, f"https://{name}.example", headers=ana)

    assert urls(client.get("/api/links?limit=2", headers=ana)) == ["https://e.example", "https://d.example"]
    assert urls(client.get("/api/links?limit=2&offset=2", headers=ana)) == ["https://c.example", "https://b.example"]
    assert urls(client.get("/api/links?limit=2&offset=4", headers=ana)) == ["https://a.example"]
    assert urls(client.get("/api/links?offset=5", headers=ana)) == []


def test_default_limit_is_50(client, db, ana):
    ana_user, _ = get_or_create_user(db, "ana@example.com")
    db.add_all([Link(url=f"https://{i}.example", owner=ana_user) for i in range(55)])
    db.flush()

    assert len(client.get("/api/links", headers=ana).json()) == 50
    assert len(client.get("/api/links?limit=100", headers=ana).json()) == 55


@pytest.mark.parametrize(
    "query",
    ["scope=all", "scope=team", "scope=mine&team_id=1", "scope=shared&team_id=1", "scope=team&team_id=x", "scope=", "limit=0", "limit=101", "limit=x", "offset=-1"],
)
def test_bad_query_params_are_rejected(client, query, ana):
    response = client.get(f"/api/links?{query}", headers=ana)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_list_without_token_is_401(client):
    response = client.get("/api/links")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}
