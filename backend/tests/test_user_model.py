import pytest
from sqlalchemy.exc import IntegrityError

from app.models import User


def test_email_is_unique_in_the_database(db):
    db.add(User(email="ana@example.com"))
    db.flush()

    db.add(User(email="ana@example.com"))
    with pytest.raises(IntegrityError):
        db.flush()
