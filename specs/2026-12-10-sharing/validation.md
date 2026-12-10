# Phases 14–18: Sharing — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] `models/share.py`, `services/access.py`, `services/shares.py`, `schemas/share.py` and `routers/shares.py` exist
- [ ] Only `access.py` decides link permissions: `grep -rn "owner_id ==" backend/app/routers` finds nothing, and `get_own_link` is gone
- [ ] One new migration; from `backend/`: `alembic downgrade -1 && alembic upgrade head` works; `alembic check` reports no new operations
- [ ] No new dependency: `git diff main -- backend/requirements.txt frontend/package.json` is empty
- [ ] Only `api.js` calls `fetch`; no raw hex colors in `.jsx` files
- [ ] No RAG or status code (Phases 20+)

## B. Tests and build
```bash
cd backend && pytest -q          # with the venv active; note the users/teams/links/link_shares counts before and after: they match
cd ../frontend && npm test && npm run build
```
- [ ] All tests pass and the build succeeds

## C. API (running server, e.g. port 8010)
Sign in as `ana@example.com`, `bob@example.com` and `carol@example.com`. Ana creates link `$L` and team `$T`, and adds Carol to `$T`.

| Request | Expected |
|---|---|
| Ana `POST /api/links/$L/shares` `{"email":"Bob@Example.com","permission":"view"}` | `201`, `user.email` = `bob@example.com` |
| The same again | `409` |
| Ana `POST …/shares` `{"email":"ana@example.com","permission":"view"}` | `400` |
| Ana `POST …/shares` `{"team_id":$T,"permission":"edit"}` | `201`, `team.name` |
| Ana `POST …/shares` `{"email":"x@example.com","team_id":$T,"permission":"view"}` | `422` |
| Bob `GET /api/links?scope=shared` | the link, `permission` `view`, `owner_email` `ana@example.com` |
| Bob `PATCH /api/links/$L` `{"title":"x"}` | `403` |
| Carol `PATCH /api/links/$L` `{"title":"Fixed"}` | `200` (edit through the team) |
| Carol `DELETE /api/links/$L` | `403` |
| Carol `GET /api/links?scope=team&team_id=$T` | the link, `permission` `edit` |
| Bob `GET /api/links?scope=team&team_id=$T` | `404` |
| Bob `POST /api/links/$L/shares` … | `403` |
| Carol leaves `$T`, then `GET /api/links/$L` | `404` |
| Ana `PATCH /api/links/$L/shares/<bob's share>` `{"permission":"edit"}`, then Bob `PATCH /api/links/$L` | `200`, then `200` |
| Ana `DELETE /api/links/$L/shares/<bob's share>`, then Bob `GET /api/links/$L` | `204`, then `404` |

- [ ] Every row matches; clean up the three users afterwards

## D. In the browser
- [ ] The nav shows **My links**, **Shared with me** and **Teams**
- [ ] On My links, **Share** opens "Share link": share with Bob as `view` and with a team as `edit`; both appear in the list; a duplicate shows "Already shared…"
- [ ] Changing a share's permission saves; **Revoke** removes it
- [ ] As Bob, **Shared with me** shows the link with "Shared by ana@example.com" and a `view` badge, and no Edit, Delete or Share
- [ ] As a team member, Teams → **Links** shows the team's links; with `edit`, **Edit** works and **Delete** is absent
- [ ] Empty states read sensibly on each view; at ~375px everything fits

## E. Documentation and specs
- [ ] README covers the share endpoints, the scopes and the new UI
- [ ] `tech-stack.md` and `roadmap.md` match the requirements

## F. Hand-over
- [ ] Commits follow the `plan.md` groups with imperative subjects
- [ ] Nothing was pushed. ✅ goes on Phases 14–18 after the merge.
