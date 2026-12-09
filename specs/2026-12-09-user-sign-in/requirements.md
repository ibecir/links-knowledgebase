# Phase 3: User model and sign-in — Requirements

- **Roadmap phase:** Phase 3 (Users and links)
- **Branch:** `feature/phase-3-user-sign-in`
- **Date:** 2026-12-09

## Context

Phases 0–2 are merged. The backend has config, a DB session, JSON error handlers and `GET /api/health`. The frontend shows "API connected". There are no tables and no migrations yet.

This phase adds the first table (`users`), Alembic to own the schema, the email sign-in endpoint and the `get_current_user` dependency that every later endpoint will use. It is backend only: the sign-in page is Phase 7.

## Scope

### In scope
1. **Alembic:** `alembic` added to `requirements.txt`; `backend/alembic.ini` and `backend/alembic/` with an `env.py` that reads `settings.database_url` and uses `Base.metadata`
2. **`User` model** (`app/models/user.py`, table `users`): `id` (integer PK), `email` (`String(320)`, unique, not null), `created_at` (timezone-aware, set by the DB)
3. **First migration:** creates `users` with a unique constraint on `email`
4. **Email rules** in one helper (`services/users.py`):
   - trim spaces and lowercase before validating and storing
   - valid when it matches a simple regex `^[^@\s]+@[^@\s]+\.[^@\s]+$` and is at most 320 characters
5. **`POST /api/session`** with `{"email": "..."}`:
   - gets the user or creates it; `201` when created, `200` when it already existed
   - body: `{"id", "email", "created_at"}`
   - invalid or missing email → `422` in the standard validation shape
6. **`get_current_user` dependency** (`app/routers/deps.py`), reading `X-User-Email`:
   - missing or blank → `400 {"detail": "X-User-Email header is required"}`
   - invalid → `422 {"detail": "Invalid email in X-User-Email header"}`
   - valid → gets **or creates** the user (D4)
7. **`GET /api/session/me`** returns the current user. It is the only endpoint that uses `get_current_user` in this phase, so the dependency is tested end to end.
8. **Layering:** routing in `routers/session.py`, logic in `services/users.py`, schemas in `schemas/user.py`
9. **Tests** (same DB, rolled back per test): sign-in create/existing/case-insensitive/trimmed/invalid; `/session/me` missing, blank, invalid, existing and new email; the unique constraint holds at the DB level
10. **README:** run `alembic upgrade head` in setup; how to create a new migration

### Out of scope
- Links, teams, shares (Phase 4 and later)
- Any frontend changes (sign-in UI is Phase 7)
- A separate test database (D1)
- Updating or deleting users, user names, sessions or tokens

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Tests use the same `linkmanager` DB. Each test runs in a transaction that is rolled back; `conftest.py` runs `alembic upgrade head` once per test session. | User's choice: no second database. Rollback keeps dev data untouched; the automatic upgrade means tests never run on an unmigrated DB. |
| D2 | Simple regex for emails, no `email-validator` | User's choice: no new dependency. Good enough for an identity that is "not a security boundary" (mission). |
| D3 | `POST /api/session` returns `201` for a new user, `200` for an existing one | User's choice: the status code tells the client whether the user was created. |
| D4 | `get_current_user` gets or creates the user | User's choice: matches the mission ("any email works") and avoids a stale-`localStorage` error after a DB reset. |
| D5 | Add `GET /api/session/me` | Gives `get_current_user` a real caller now, so Phase 5 starts from a tested dependency. |
| D6 | Emails are stored lowercased and trimmed; uniqueness is on the stored value | `Foo@X.com` and ` foo@x.com ` are the same user, as `tech-stack.md` requires. |
| D7 | `get_current_user` lives in `app/routers/deps.py` | It is an HTTP concern (reads a header, raises HTTP errors); the lookup itself stays in `services/users.py`. |

## Spec updates in this phase
- `tech-stack.md`: emails are validated with a simple regex (no `email-validator`); tests run on the same DB inside rolled-back transactions and apply migrations first; `routers/deps.py` holds shared dependencies
- `roadmap.md`: Phase 3 lists `GET /api/session/me` and the `/api` prefix
