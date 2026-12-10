import pytest
from sqlalchemy import select

from app.models import Link


@pytest.fixture
def link(client, ana):
    response = client.post("/api/links", json={"url": "https://example.com"}, headers=ana)
    assert response.status_code == 201
    return response.json()


def test_delete_own_link_returns_204_without_body(client, db, link, ana):
    response = client.delete(f"/api/links/{link['id']}", headers=ana)

    assert response.status_code == 204
    assert response.content == b""
    assert db.scalar(select(Link).where(Link.id == link["id"])) is None


def test_deleted_link_is_gone_from_the_list(client, link, ana):
    client.delete(f"/api/links/{link['id']}", headers=ana)

    assert client.get("/api/links", headers=ana).json() == []


def test_second_delete_is_404(client, link, ana):
    client.delete(f"/api/links/{link['id']}", headers=ana)

    response = client.delete(f"/api/links/{link['id']}", headers=ana)

    assert response.status_code == 404
    assert response.json() == {"detail": "Link not found"}


def test_another_users_link_is_404_and_kept(client, link, ana, bob):
    response = client.delete(f"/api/links/{link['id']}", headers=bob)

    assert response.status_code == 404
    assert client.get(f"/api/links/{link['id']}", headers=ana).status_code == 200


def test_out_of_range_id_is_404(client, ana):
    assert client.delete("/api/links/2147483648", headers=ana).status_code == 404


def test_non_integer_id_is_422(client, ana):
    assert client.delete("/api/links/abc", headers=ana).status_code == 422


def test_delete_without_token_is_401(client, link):
    assert client.delete(f"/api/links/{link['id']}").status_code == 401
