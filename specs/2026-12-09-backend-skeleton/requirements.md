# Phase 1: Backend skeleton — Requirements

- **Roadmap phase:** Phase 1 (Foundation)
- **Branch:** `feature/phase-1-backend-skeleton`
- **Date:** 2026-12-09

## Context

Phase 0 is merged. The repo has the specs, `.gitignore`, `README.md`, `CLAUDE.md` and a local PostgreSQL database `linkmanager` (`localhost:5432`, user `becirisakovic`, no password). There is no application code yet.

This phase creates the FastAPI backend with the folder structure from `tech-stack.md`. It proves three things: the app starts, the database connection works, and errors come back as JSON. It adds no domain features.

## Scope

### In scope
1. **Python environment:** a virtual env `backend/.venv` created with **Python 3.13**
2. **`backend/requirements.txt`** (version ranges, not exact pins): `fastapi`, `uvicorn[standard]`, `sqlalchemy` 2.x, `psycopg[binary]` 3.x, `pydantic-settings`, `pytest`, `httpx`
3. **`backend/.env.example`:** `DATABASE_URL`, `CORS_ORIGINS`
4. **Folder structure** exactly as in `tech-stack.md`: `app/{__init__,main,config,database}.py` and packages `models/`, `schemas/`, `routers/` and `services/`, each with an `__init__.py`
5. **`config.py`:** a `Settings` class (pydantic-settings) that reads `backend/.env`. `CORS_ORIGINS` is a comma-separated string exposed as a list.
6. **`database.py`:** SQLAlchemy engine, `SessionLocal`, `Base` (`DeclarativeBase`), and a `get_db()` dependency
7. **CORS middleware** allowing the origins from `CORS_ORIGINS`
8. **API prefix `/api`:** every router is mounted under `/api`
9. **`GET /api/health`** pings the database (`SELECT 1`):
   - DB up: `200 {"status": "ok", "database": "ok"}`
   - DB down: `503 {"status": "error", "database": "unavailable"}`
   - Routing in `routers/health.py`, the DB check in `services/health.py`, the response model in `schemas/health.py`
10. **JSON error handlers** in `main.py`:
    - HTTP errors (404, 405 …) → `{"detail": "<message>"}` with the same status
    - Validation errors → `422 {"detail": "Validation error", "errors": [...]}`
    - Unexpected exceptions → `500 {"detail": "Internal server error"}`, with the error logged and no stack trace in the response
11. **Tests** (`backend/tests/`, pytest + `TestClient`): health OK, health with the DB down, JSON 404, JSON 405, JSON 500, and the CORS preflight
12. **README** Backend section: set up the venv, install, configure `.env`, run, test, and where the API docs are

### Out of scope
- Alembic, models and migrations (Phase 3)
- Any user, link, team or share endpoints (Phase 3 and later)
- A separate test database (decision D3)
- Linting or formatting tools, CI
- Frontend (Phase 2)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Python 3.13 in `backend/.venv` | The system `python3` is 3.9 (below 3.12+). 3.13 is stable and has wheels for every dependency. |
| D2 | `/api/health` pings the DB | It proves `config.py` and `database.py` really work. A down DB gives `503`, not a crash. |
| D3 | Tests use the same `linkmanager` DB | Simplest setup. Tests must not leave data behind. This can be revisited when tests start writing data (Phase 3+). `tech-stack.md` is updated to match. |
| D4 | All routes under `/api` | A clear split between the API and the frontend's routes. `tech-stack.md` and `roadmap.md` are updated to match. |
| D5 | Validation errors keep a string `detail` plus an `errors` list | Keeps the `{"detail": "<message>"}` contract from `tech-stack.md` while still giving per-field errors. |
| D6 | Version ranges in `requirements.txt`, not exact pins | Not chosen. Ranges keep installs working across patch releases. |
| D7 | Default dev port 8000 in the docs | The FastAPI convention. Anyone with 8000 taken runs `--port <other>`; the README says so. |

## Spec updates in this phase
- `tech-stack.md`: tests run on the same local DB; all routes are under `/api`; `VITE_API_URL` includes `/api`
- `roadmap.md`: Phase 1 says `GET /api/health`
