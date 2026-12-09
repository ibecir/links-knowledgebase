# Phase 3: User model and sign-in — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`).

## A. Structure
- [ ] `alembic.ini`, `alembic/env.py` and exactly one migration in `alembic/versions/` exist
- [ ] `app/models/user.py`, `app/schemas/user.py`, `app/services/users.py`, `app/routers/session.py` and `app/routers/deps.py` exist
- [ ] No link, team or share code exists yet; `frontend/` is unchanged (`git diff main --stat -- frontend` is empty)
- [ ] No `create_all` in `app/`: `grep -rn "create_all" app` finds nothing

## B. Clean install and migrations
```bash
rm -rf .venv && python3.13 -m venv .venv && .venv/bin/pip install -q -r requirements.txt
alembic downgrade base && alembic upgrade head
psql -d linkmanager -c '\d users'
```
- [ ] The install finishes with no errors
- [ ] Downgrade and upgrade both succeed
- [ ] `users` has `id`, `email` (`varchar(320)`, not null, unique) and `created_at` (`timestamp with time zone`, default `now()`)
- [ ] `alembic check` reports no differences between the models and the DB

## C. Tests
```bash
psql -d linkmanager -tAc "select count(*) from users"   # note the number
pytest -q
psql -d linkmanager -tAc "select count(*) from users"   # same number
```
- [ ] All tests pass, including the Phase 1 tests
- [ ] The user count is the same before and after the run

## D. Running server
```bash
uvicorn app.main:app --port 8000      # use another port if 8000 is taken
```
| Request | Expected |
|---|---|
| `curl -i -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"Ana@Example.com"}'` | `201`, `{"id":…,"email":"ana@example.com","created_at":…}` |
| The same request again | `200`, the same `id` |
| `curl -i -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"nope"}'` | `422`, `{"detail":"Validation error","errors":[…]}` |
| `curl -i localhost:8000/api/session/me` | `400`, `{"detail":"X-User-Email header is required"}` |
| `curl -i localhost:8000/api/session/me -H 'X-User-Email: bad'` | `422`, `{"detail":"Invalid email in X-User-Email header"}` |
| `curl -i localhost:8000/api/session/me -H 'X-User-Email: ANA@example.com'` | `200`, the same user as above |
| Open `localhost:8000/docs` | Swagger UI lists `POST /api/session` and `GET /api/session/me` |

- [ ] Every row matches
- [ ] Clean up the demo user afterwards: `psql -d linkmanager -c "delete from users where email='ana@example.com'"`

## E. Documentation and specs
- [ ] The README Backend section includes `alembic upgrade head` and how to create a migration
- [ ] `tech-stack.md` records the regex email check, the rolled-back test transactions and `routers/deps.py`
- [ ] `roadmap.md` Phase 3 lists `POST /api/session` and `GET /api/session/me`

## F. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
