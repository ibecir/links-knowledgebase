import pytest
from sqlalchemy import select

from app.models import Link

ANA = {"X-User-Email": "ana@example.com"}
BOB = {"X-User-Email": "bob@example.com"}


@pytest.fixture
def link(client):
    response = client.post("/api/links", json={"url": "https://example.com"}, headers=ANA)
    assert response.status_code == 201
    return response.json()


def test_delete_own_link_returns_204_without_body(client, db, link):
    response = client.delete(f"/api/links/{link['id']}", headers=ANA)

    assert response.status_code == 204
    assert response.content == b""
    assert db.scalar(select(Link).where(Link.id == link["id"])) is None


def test_deleted_link_is_gone_from_the_list(client, link):
    client.delete(f"/api/links/{link['id']}", headers=ANA)

    assert client.get("/api/links", headers=ANA).json() == []


def test_second_delete_is_404(client, link):
    client.delete(f"/api/links/{link['id']}", headers=ANA)

    response = client.delete(f"/api/links/{link['id']}", headers=ANA)

    assert response.status_code == 404
    assert response.json() == {"detail": "Link not found"}


def test_another_users_link_is_404_and_kept(client, link):
    response = client.delete(f"/api/links/{link['id']}", headers=BOB)

    assert response.status_code == 404
    assert client.get(f"/api/links/{link['id']}", headers=ANA).status_code == 200


def test_out_of_range_id_is_404(client):
    assert client.delete("/api/links/2147483648", headers=ANA).status_code == 404


def test_non_integer_id_is_422(client):
    assert client.delete("/api/links/abc", headers=ANA).status_code == 422


def test_delete_without_header_is_400(client, link):
    assert client.delete(f"/api/links/{link['id']}").status_code == 400
