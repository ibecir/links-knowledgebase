from datetime import UTC, datetime

import pytest

from app.models import Link
from app.services.users import get_or_create_user

ANA = {"X-User-Email": "ana@example.com"}
BOB = {"X-User-Email": "bob@example.com"}


def create(client, url, headers=ANA):
    response = client.post("/api/links", json={"url": url}, headers=headers)
    assert response.status_code == 201
    return response.json()


def urls(response):
    return [link["url"] for link in response.json()]


def test_empty_list(client):
    response = client.get("/api/links", headers=ANA)

    assert response.status_code == 200
    assert response.json() == []


def test_lists_only_the_callers_own_links(client):
    create(client, "https://ana.example")
    create(client, "https://bob.example", headers=BOB)

    assert urls(client.get("/api/links", headers=ANA)) == ["https://ana.example"]
    assert urls(client.get("/api/links", headers=BOB)) == ["https://bob.example"]


def test_scope_mine_is_the_default(client):
    create(client, "https://ana.example")

    explicit = client.get("/api/links?scope=mine", headers=ANA)

    assert explicit.status_code == 200
    assert explicit.json() == client.get("/api/links", headers=ANA).json()


def test_newest_first(client, db):
    ana, _ = get_or_create_user(db, "ana@example.com")
    db.add_all(
        [
            Link(url="https://old.example", owner=ana, created_at=datetime(2024, 1, 1, tzinfo=UTC)),
            Link(url="https://new.example", owner=ana, created_at=datetime(2026, 1, 1, tzinfo=UTC)),
            Link(url="https://mid.example", owner=ana, created_at=datetime(2025, 1, 1, tzinfo=UTC)),
        ]
    )
    db.flush()

    assert urls(client.get("/api/links", headers=ANA)) == [
        "https://new.example",
        "https://mid.example",
        "https://old.example",
    ]


def test_same_created_at_falls_back_to_newest_id(client):
    # Inside the test transaction now() is constant, so all three share created_at.
    for name in ["a", "b", "c"]:
        create(client, f"https://{name}.example")

    assert urls(client.get("/api/links", headers=ANA)) == ["https://c.example", "https://b.example", "https://a.example"]


def test_limit_and_offset(client):
    for name in ["a", "b", "c", "d", "e"]:
        create(client, f"https://{name}.example")

    assert urls(client.get("/api/links?limit=2", headers=ANA)) == ["https://e.example", "https://d.example"]
    assert urls(client.get("/api/links?limit=2&offset=2", headers=ANA)) == ["https://c.example", "https://b.example"]
    assert urls(client.get("/api/links?limit=2&offset=4", headers=ANA)) == ["https://a.example"]
    assert urls(client.get("/api/links?offset=5", headers=ANA)) == []


def test_default_limit_is_50(client, db):
    ana, _ = get_or_create_user(db, "ana@example.com")
    db.add_all([Link(url=f"https://{i}.example", owner=ana) for i in range(55)])
    db.flush()

    assert len(client.get("/api/links", headers=ANA).json()) == 50
    assert len(client.get("/api/links?limit=100", headers=ANA).json()) == 55


@pytest.mark.parametrize(
    "query",
    ["scope=shared", "scope=team", "scope=", "limit=0", "limit=101", "limit=x", "offset=-1"],
)
def test_bad_query_params_are_rejected(client, query):
    response = client.get(f"/api/links?{query}", headers=ANA)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_list_without_header_is_rejected(client):
    response = client.get("/api/links")

    assert response.status_code == 400
    assert response.json() == {"detail": "X-User-Email header is required"}
