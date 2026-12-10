from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.database import engine, get_db
from app.main import app
from app.services.auth import create_access_token
from app.services.users import get_or_create_user

BACKEND_DIR = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session", autouse=True)
def migrated_database():
    """Bring the local database up to the latest migration once per test run."""
    config = Config(BACKEND_DIR / "alembic.ini")
    config.attributes["configure_logger"] = False  # keep pytest's logging setup
    command.upgrade(config, "head")


@pytest.fixture
def db():
    """A session inside a transaction that is rolled back after the test.

    Tests share the dev `linkmanager` database, so nothing they write may survive.
    Commits made by app code only release a SAVEPOINT; the outer transaction is undone.
    """
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def client(db):
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def headers_for(db):
    """Build `Authorization` headers for an email, creating the user if needed."""

    def make(email: str) -> dict[str, str]:
        user, _ = get_or_create_user(db, email)
        return {"Authorization": f"Bearer {create_access_token(user)}"}

    return make


@pytest.fixture
def ana(headers_for):
    return headers_for("ana@example.com")


@pytest.fixture
def bob(headers_for):
    return headers_for("bob@example.com")
