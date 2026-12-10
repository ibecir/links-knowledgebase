import pytest

ANA = {"X-User-Email": "ana@example.com"}
BOB = {"X-User-Email": "bob@example.com"}


def create(client, headers=ANA, **body):
    body.setdefault("url", "https://example.com")
    response = client.post("/api/links", json=body, headers=headers)
    assert response.status_code == 201
    return response.json()


def test_read_own_link(client):
    link = create(client, title="Example")

    response = client.get(f"/api/links/{link['id']}", headers=ANA)

    assert response.status_code == 200
    assert response.json() == link


def test_missing_link_is_404(client):
    link = create(client)
    client.delete(f"/api/links/{link['id']}", headers=ANA)

    response = client.get(f"/api/links/{link['id']}", headers=ANA)

    assert response.status_code == 404
    assert response.json() == {"detail": "Link not found"}


def test_another_users_link_is_404(client):
    link = create(client, headers=BOB)

    response = client.get(f"/api/links/{link['id']}", headers=ANA)

    assert response.status_code == 404
    assert response.json() == {"detail": "Link not found"}


@pytest.mark.parametrize("link_id", ["0", "-1", "2147483648", "99999999999999999999"])
def test_out_of_range_id_is_404(client, link_id):
    response = client.get(f"/api/links/{link_id}", headers=ANA)

    assert response.status_code == 404


@pytest.mark.parametrize("link_id", ["abc", "1.5"])
def test_non_integer_id_is_422(client, link_id):
    response = client.get(f"/api/links/{link_id}", headers=ANA)

    assert response.status_code == 422
    assert response.json()["detail"] == "Validation error"


def test_read_without_header_is_400(client):
    link = create(client)

    response = client.get(f"/api/links/{link['id']}")

    assert response.status_code == 400
