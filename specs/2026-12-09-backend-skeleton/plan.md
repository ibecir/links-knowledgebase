# Phase 1: Backend skeleton — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec alignment ✅
1.1 `tech-stack.md`:
- Backend rules: all routers are mounted under `/api`
- Tests: pytest runs on the same local `linkmanager` DB (no separate test DB for now)
- Frontend `.env.example`: `VITE_API_URL=http://localhost:8000/api`

1.2 `roadmap.md`: Phase 1 says `GET /api/health`

1.3 Commit: `Align specs with Phase 1 decisions`

## 2. Project setup ✅
2.1 Create `backend/` with the folder structure: `app/__init__.py`, plus `models/`, `schemas/`, `routers/` and `services/`, each with an `__init__.py`

2.2 `backend/requirements.txt` with version ranges:
```
fastapi>=0.115,<1
uvicorn[standard]>=0.30
sqlalchemy>=2.0,<3
psycopg[binary]>=3.2,<4
pydantic-settings>=2.4,<3
pytest>=8
httpx>=0.27
```
2.3 `backend/.env.example`:
```
DATABASE_URL=postgresql+psycopg://becirisakovic@localhost:5432/linkmanager
CORS_ORIGINS=http://localhost:5173
```
2.4 Create the venv and install: `python3.13 -m venv backend/.venv && backend/.venv/bin/pip install -r backend/requirements.txt`

2.5 Commit: `Add backend structure and requirements`

## 3. Config and database ✅
3.1 `app/config.py`: `Settings(BaseSettings)` with `database_url`, `cors_origins` (a string), a `cors_origin_list` property, `env_file=".env"`, and a module-level `settings`

3.2 `app/database.py`: `engine = create_engine(settings.database_url, pool_pre_ping=True)`, `SessionLocal`, `class Base(DeclarativeBase)`, and `get_db()` (yield a session, then close it)

3.3 Commit: `Add settings and database session`

## 4. App, CORS and error handlers ✅
4.1 `app/main.py`: `FastAPI(title="Link Manager API")`, `CORSMiddleware` (origins from settings, credentials, all methods and headers)

4.2 Exception handlers: `StarletteHTTPException` → `{"detail"}`; `RequestValidationError` → `422 {"detail": "Validation error", "errors"}`; `Exception` → log it and return `500 {"detail": "Internal server error"}`

4.3 Commit: `Add FastAPI app with CORS and JSON error handlers`

## 5. Health endpoint ✅
5.1 `schemas/health.py`: a `HealthResponse(status: str, database: str)` model

5.2 `services/health.py`: `database_is_up(db) -> bool`, which runs `SELECT 1` and returns `False` on a `SQLAlchemyError`

5.3 `routers/health.py`: `GET /health` (`response_model=HealthResponse`). It returns 200 when the DB is up and a 503 JSON response otherwise.

5.4 `main.py`: `app.include_router(health.router, prefix="/api")`

5.5 Commit: `Add /api/health endpoint with database check`

## 6. Tests ✅
6.1 `tests/conftest.py`: a `client` fixture (`TestClient(app)`)

6.2 `tests/test_health.py`: health is 200 with `{"status": "ok", "database": "ok"}`; with `get_db` overridden by a session whose `execute` raises `OperationalError`, it is 503 with `{"status": "error", "database": "unavailable"}`

6.3 `tests/test_errors.py`: an unknown route gives JSON 404; `POST /api/health` gives JSON 405; a temporary route that raises gives JSON 500 (`raise_server_exceptions=False`), with no stack trace in the body

6.4 `tests/test_cors.py`: an `OPTIONS /api/health` preflight from `http://localhost:5173` returns `access-control-allow-origin`, and one from an unknown origin does not

6.5 Commit: `Add backend tests for health, errors and CORS`

## 7. README ✅
7.1 Replace "Coming in Phase 1" with: create the venv (`python3.13`), install, `cp .env.example .env`, run `uvicorn app.main:app --reload` (with a note that `--port` works if 8000 is taken), test with `pytest`, and the API docs at `/docs`

7.2 Commit: `Document backend setup in README`

## 8. Validate and hand over ✅
8.1 Run every check in `validation.md`

8.2 List the local commits for the user to test and push. **Do not push.**
