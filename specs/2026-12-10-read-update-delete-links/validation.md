# Phase 6: Read, update and delete own links (API) — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`).

## A. Structure
- [ ] `routers/links.py` has `GET`, `PATCH` and `DELETE` on `/links/{link_id}`
- [ ] No `services/access.py` and no team or share code: `ls app/services app/models | grep -i -E "access|team|share"` finds nothing
- [ ] No new migration (two files in `alembic/versions/`); `alembic check` reports no new operations
- [ ] `frontend/` and `requirements.txt` are unchanged: `git diff main --stat -- ../frontend requirements.txt` is empty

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
First create a link as Ana and note its `id` (`$ID` below):
`curl -s -X POST localhost:8000/api/links -H 'X-User-Email: ana@example.com' -H 'Content-Type: application/json' -d '{"url":"https://example.com","title":"Example"}'`

| Request | Expected |
|---|---|
| `curl -i localhost:8000/api/links/$ID -H 'X-User-Email: ana@example.com'` | `200`, the link |
| `curl -i localhost:8000/api/links/$ID -H 'X-User-Email: bob@example.com'` | `404`, `{"detail":"Link not found"}` |
| `curl -i localhost:8000/api/links/99999999999 -H 'X-User-Email: ana@example.com'` | `404` |
| `curl -i localhost:8000/api/links/abc -H 'X-User-Email: ana@example.com'` | `422` |
| `curl -i -X PATCH localhost:8000/api/links/$ID -H 'X-User-Email: ana@example.com' -H 'Content-Type: application/json' -d '{"title":null}'` | `200`, `title` `null`, the URL unchanged, a later `updated_at` |
| The same with `-d '{}'` | `422` |
| The same with `-d '{"url":"ftp://x.com"}'` | `422` |
| The same with `-H 'X-User-Email: bob@example.com' -d '{"title":"Mine"}'` | `404` |
| `curl -i -X DELETE localhost:8000/api/links/$ID -H 'X-User-Email: bob@example.com'` | `404` |
| `curl -i -X DELETE localhost:8000/api/links/$ID -H 'X-User-Email: ana@example.com'` | `204`, no body |
| The same request again | `404` |
| Open `localhost:8000/docs` | Swagger UI lists `GET`, `PATCH` and `DELETE /api/links/{link_id}` |

- [ ] Every row matches
- [ ] Clean up afterwards: `psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com')"`

## D. Documentation and specs
- [ ] The README Backend section shows example requests for the three endpoints
- [ ] `tech-stack.md` records partial PATCH and the bodiless `204`
- [ ] `roadmap.md` Phase 6 uses `/api/links/{id}`

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
