# Phase 5: Create and list own links (API) — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`).

## A. Structure
- [ ] `app/routers/links.py`, `app/schemas/link.py` and `app/services/links.py` exist
- [ ] No new migration: exactly two files in `alembic/versions/`; `alembic check` reports no new operations
- [ ] No `/links/{id}` route, no team or share code: `grep -rn "{link_id}\|{id}" app/routers` and `ls app/models | grep -i -E "team|share"` find nothing
- [ ] `frontend/` is unchanged: `git diff main --stat -- ../frontend` is empty
- [ ] No new dependency: `git diff main -- requirements.txt` is empty

## B. Tests
```bash
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # note
pytest -q
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # same
```
- [ ] All tests pass, including the earlier phases' tests
- [ ] The counts are the same before and after the run

## C. Running server
```bash
uvicorn app.main:app --port 8000      # use another port if 8000 is taken
```
| Request | Expected |
|---|---|
| `curl -i -X POST localhost:8000/api/links -H 'X-User-Email: ana@example.com' -H 'Content-Type: application/json' -d '{"url":" https://Example.com/a ","title":"  "}'` | `201`, `url` `https://Example.com/a`, `title` `null`, `status` `pending` |
| The same with `-d '{"url":"ftp://example.com"}'` | `422`, `{"detail":"Validation error","errors":[…]}` |
| The same with `-d '{"url":"https://"}'` | `422` |
| `curl -i -X POST localhost:8000/api/links -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'` (no header) | `400`, `{"detail":"X-User-Email header is required"}` |
| `curl -i localhost:8000/api/links -H 'X-User-Email: ana@example.com'` | `200`, an array with Ana's link |
| `curl -i localhost:8000/api/links -H 'X-User-Email: bob@example.com'` | `200`, `[]` |
| `curl -i 'localhost:8000/api/links?scope=shared' -H 'X-User-Email: ana@example.com'` | `422` |
| `curl -i 'localhost:8000/api/links?limit=0' -H 'X-User-Email: ana@example.com'` | `422` |
| Open `localhost:8000/docs` | Swagger UI lists `POST /api/links` and `GET /api/links` |

- [ ] Every row matches
- [ ] Clean up afterwards: `psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com')"` (links cascade)

## D. Documentation and specs
- [ ] The README Backend section shows example requests for both endpoints
- [ ] `tech-stack.md` records the URL and title rules and `limit`/`offset` paging
- [ ] `roadmap.md` Phase 5 uses `/api/links` and lists `limit`/`offset`

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
