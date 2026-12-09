# Phase 1: Backend skeleton — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`) and `.env` copied from `.env.example`.

## A. Structure
- [ ] `backend/app/` has `__init__.py`, `main.py`, `config.py`, `database.py` and the packages `models/`, `schemas/`, `routers/` and `services/` (each with an `__init__.py`)
- [ ] `backend/requirements.txt` and `backend/.env.example` exist. `.env` and `.venv/` are **not** tracked (`git status` doesn't list them).
- [ ] `python --version` in the venv is 3.13.x
- [ ] No models, migrations or link/user endpoints exist yet

## B. Clean install
```bash
rm -rf .venv && python3.13 -m venv .venv && .venv/bin/pip install -q -r requirements.txt
```
- [ ] The install finishes with no errors

## C. Tests
```bash
pytest -q
```
- [ ] All tests pass (health OK, health with the DB down, 404, 405, 500, CORS allowed and denied)
- [ ] After the run, the `linkmanager` DB has no tables: `psql -d linkmanager -tAc "select count(*) from pg_tables where schemaname='public'"` → `0`

## D. Running server
```bash
uvicorn app.main:app --port 8000      # use another port if 8000 is taken
```
| Request | Expected |
|---|---|
| `curl -i localhost:8000/api/health` | `200`, `{"status":"ok","database":"ok"}` |
| `curl -i localhost:8000/nope` | `404`, `{"detail":"Not Found"}`, `content-type: application/json` |
| `curl -i -X POST localhost:8000/api/health` | `405`, JSON `detail` |
| `curl -i -X OPTIONS localhost:8000/api/health -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET"` | `200` with `access-control-allow-origin: http://localhost:5173` |
| Open `localhost:8000/docs` | Swagger UI lists `GET /api/health` |

- [ ] Every row matches

## E. Database down
Start the server with a database that doesn't exist:
```bash
DATABASE_URL=postgresql+psycopg://becirisakovic@localhost:5432/does_not_exist uvicorn app.main:app --port 8000
curl -i localhost:8000/api/health
```
- [ ] The server **starts** (no crash at import)
- [ ] The response is `503` with `{"status":"error","database":"unavailable"}`

## F. Documentation and specs
- [ ] Following the README Backend section word for word on a fresh clone gives a running API and passing tests
- [ ] `tech-stack.md` says routes are under `/api`, tests use the local `linkmanager` DB, and `VITE_API_URL` ends in `/api`
- [ ] `roadmap.md` Phase 1 says `GET /api/health`

## G. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
