# Phases 11–12: Teams API — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`).

## A. Structure
- [ ] `models/team.py`, `schemas/team.py`, `services/teams.py` and `routers/teams.py` exist; `main.py` mounts the router under `/api`
- [ ] No share or access code: `ls app/services app/models | grep -i -E "access|share"` finds nothing
- [ ] One new migration (three files in `alembic/versions/`); `alembic downgrade -1 && alembic upgrade head` works; `alembic check` reports no new operations
- [ ] `frontend/` and `requirements.txt` are unchanged: `git diff main --stat -- ../frontend requirements.txt` is empty

## B. Tests
```bash
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from teams), (select count(*) from team_members)"   # note
pytest -q
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from teams), (select count(*) from team_members)"   # same
```
- [ ] All tests pass, including the earlier phases' tests
- [ ] The counts are the same before and after the run

## C. Running server
```bash
uvicorn app.main:app --port 8000      # use another port if 8000 is taken
ANA=$(curl -s -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"ana@example.com"}' | python -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
BOB=$(curl -s -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"bob@example.com"}' | python -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
```
Create a team as Ana and note its `id` (`$T`) below. `$ANA_ID` and `$BOB_ID` are the `user.id` values the two sign-ins return.

| Request | Expected |
|---|---|
| `curl -i -X POST localhost:8000/api/teams -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"name":" Study group "}'` | `201`, name `Study group`, members `[ana]` |
| The same with `{"name":"study GROUP"}` | `409` |
| The same with `{"name":"  "}` | `422` |
| `curl -i localhost:8000/api/teams -H "Authorization: Bearer $BOB"` | `200`, `[]` |
| `curl -i -X POST localhost:8000/api/teams/$T/members -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -d '{"email":"Bob@Example.com"}'` | `201`, `{"id":…,"email":"bob@example.com"}` |
| The same again | `409` |
| The same with `{"email":"new.person@example.com"}` | `201`; that user now exists |
| `curl -i localhost:8000/api/teams -H "Authorization: Bearer $BOB"` | `200`, the team with three members |
| `curl -i -X PATCH localhost:8000/api/teams/$T -H "Authorization: Bearer $BOB" -H 'Content-Type: application/json' -d '{"name":"Mine"}'` | `403` |
| The same with `$ANA` | `200`, renamed |
| `curl -i -X DELETE localhost:8000/api/teams/$T/members/$ANA_ID -H "Authorization: Bearer $BOB"` | `403` |
| `curl -i -X DELETE localhost:8000/api/teams/$T/members/$ANA_ID -H "Authorization: Bearer $ANA"` | `400`, the owner cannot leave |
| `curl -i -X DELETE localhost:8000/api/teams/$T/members/$BOB_ID -H "Authorization: Bearer $BOB"` | `204` (Bob leaves) |
| `curl -i -X PATCH localhost:8000/api/teams/$T -H "Authorization: Bearer $BOB" -H 'Content-Type: application/json' -d '{"name":"x"}'` | `404` (no longer a member) |
| `curl -i -X DELETE localhost:8000/api/teams/$T -H "Authorization: Bearer $ANA"` | `204`; `GET /api/teams` as Ana no longer lists it |
| `curl -i localhost:8000/api/teams` | `401` |
| Open `localhost:8000/docs` | Swagger UI lists the six team endpoints |

- [ ] Every row matches
- [ ] Clean up afterwards: `psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com','new.person@example.com')"`

## D. Documentation and specs
- [ ] The README Backend section shows example team requests
- [ ] `tech-stack.md` lists `403` and `409`, has the Teams rule and the paging exception
- [ ] `roadmap.md` Phases 11–12 use `/api/teams` paths

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on both roadmap phases after the merge.
