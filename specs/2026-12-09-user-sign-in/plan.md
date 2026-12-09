# Phase 3: User model and sign-in — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec alignment ✅
1.1 `tech-stack.md`: regex email validation (D2), rolled-back test transactions with migrations applied first (D1), `routers/deps.py` (D7)

1.2 `roadmap.md`: Phase 3 says `POST /api/session` and lists `GET /api/session/me`

1.3 Commit: `Add Phase 3 user sign-in spec`

## 2. Alembic and the User model ✅
2.1 `requirements.txt`: add `alembic>=1.13,<2`; install into the venv

2.2 `app/models/user.py`: `User(Base)` with `id`, `email` (`String(320)`, unique), `created_at` (`DateTime(timezone=True)`, `server_default=func.now()`); export it from `app/models/__init__.py`

2.3 `alembic init alembic`; `alembic.ini` with no hard-coded URL; `env.py` sets the URL from `settings.database_url` and `target_metadata = Base.metadata` (importing `app.models`)

2.4 Autogenerate the first migration `create users table`, review it, and apply it with `alembic upgrade head`

2.5 Commit: `Add Alembic and the User model`

## 3. Sign-in service and endpoints ✅
3.1 `services/users.py`: `normalize_email(raw) -> str`, `is_valid_email(email) -> bool`, `get_or_create_user(db, email) -> tuple[User, bool]` (the bool is `created`; handles a concurrent insert with `IntegrityError` → rollback → re-read)

3.2 `schemas/user.py`: `SessionRequest(email)` with a validator that normalizes and checks the email; `UserRead(id, email, created_at)` with `from_attributes`

3.3 `routers/deps.py`: `get_current_user(x_user_email: str | None = Header(None), db=Depends(get_db))` → `400` / `422` / user

3.4 `routers/session.py`: `POST /session` (`201`/`200`) and `GET /session/me`; mount it under `/api` in `main.py`

3.5 Commit: `Add email sign-in and current-user dependency`

## 4. Tests ✅
4.1 `tests/conftest.py`: a session-scoped fixture runs `alembic upgrade head`; a `db` fixture opens a connection, begins a transaction and binds a `Session` with `join_transaction_mode="create_savepoint"`; `client` overrides `get_db` with it; everything is rolled back after each test

4.2 `tests/test_session.py`: create → `201`; same email again → `200`, same `id`; `Foo@Example.COM ` → stored as `foo@example.com`, same user; invalid and missing email → `422`

4.3 `tests/test_current_user.py`: no header → `400`; blank header → `400`; invalid → `422`; existing user → `200` with that user; unknown valid email → `200` and the user now exists

4.4 `tests/test_user_model.py`: inserting two users with the same email raises `IntegrityError`

4.5 Commit: `Add tests for sign-in and current user`

## 5. README ✅
5.1 Backend setup gains `alembic upgrade head`; add "Create a migration" (`alembic revision --autogenerate -m "..."`); note that tests apply migrations themselves and roll back their data

5.2 Commit: `Document migrations in README`

## 6. Validate and hand over ✅
6.1 Run every check in `validation.md`

6.2 List the local commits for the user to test and push. **Do not push.**
