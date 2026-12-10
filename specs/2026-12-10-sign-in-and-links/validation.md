# Phases 7 and 8: Email sign-in with JWT, and the My links list — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] Backend: `app/services/auth.py` exists; `grep -rn "X-User-Email\|x_user_email" app tests` finds only `test_old_email_header_is_not_accepted`
- [ ] Backend: `requirements.txt` adds only PyJWT; `.env.example` lists `JWT_SECRET` and `JWT_EXPIRE_DAYS`; no new migration (`alembic check` is clean)
- [ ] Frontend: `src/context/userStore.js`, `src/pages/SignIn.jsx`, `src/pages/Links.jsx`, `src/hooks/useLinks.js`, `src/components/LinkCard.jsx`, `src/components/StatusBadge.jsx` exist
- [ ] Frontend: `package.json` adds only `zustand` and `react-router` as dependencies
- [ ] Only `api.js` calls `fetch`: `grep -rn "fetch(" src --include=*.js --include=*.jsx | grep -v test` lists only `src/services/api.js`
- [ ] No raw hex colors in components: `grep -rn "#[0-9A-Fa-f]\{6\}" src --include=*.jsx` finds nothing
- [ ] No link form, edit or delete UI (Phases 9–10)

## B. Backend tests (from `backend/`, venv active)
```bash
pip install -r requirements.txt
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # note
pytest -q
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # same
```
- [ ] All tests pass; the counts are the same before and after

## C. Frontend tests and build (from `frontend/`)
```bash
npm install
npm test
npm run build
```
- [ ] All tests pass and the build succeeds with no errors

## D. API by hand
```bash
uvicorn app.main:app --port 8000      # from backend/
TOKEN=$(curl -s -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"ana@example.com"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
```
| Request | Expected |
|---|---|
| `curl -i -X POST localhost:8000/api/session -H 'Content-Type: application/json' -d '{"email":"ana@example.com"}'` | `200` (or `201` the first time), `{"access_token":…,"token_type":"bearer","user":{…}}` |
| `curl -i localhost:8000/api/session/me -H "Authorization: Bearer $TOKEN"` | `200`, Ana |
| `curl -i localhost:8000/api/session/me` | `401`, `{"detail":"Not authenticated"}`, `WWW-Authenticate: Bearer` |
| `curl -i localhost:8000/api/session/me -H 'Authorization: Bearer nope'` | `401`, `{"detail":"Invalid or expired token"}` |
| `curl -i localhost:8000/api/links -H 'X-User-Email: ana@example.com'` | `401` (the old header no longer works) |
| `curl -i -X POST localhost:8000/api/links -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'` | `201` |
| `curl -i localhost:8000/api/links -H "Authorization: Bearer $TOKEN"` | `200`, Ana's link |

- [ ] Every row matches

## E. In the browser
Run the backend and `npm run dev`, then open http://localhost:5173.
- [ ] `/` redirects to `/signin` when signed out; the page shows "API connected"
- [ ] An invalid email shows the API's error; a valid one goes to "My links" and the header shows the email
- [ ] With no links, the empty state shows; after adding 25 links with `curl`, 20 show and **Load more** shows the other 5, then disappears
- [ ] Each card shows the title (or URL), host, date and a yellow `pending` badge; the link opens in a new tab
- [ ] Reloading keeps you signed in; **Switch user** goes back to `/signin`, and another email shows that user's (empty) list
- [ ] With the backend stopped, the list shows an error with **Retry**
- [ ] On a phone-width window (DevTools, ~375px) the layout is a single readable column with no horizontal scroll
- [ ] Clean up: `psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com')"`

## F. Documentation and specs
- [ ] The README covers `JWT_SECRET`, the token flow, `curl` with `Authorization`, and the frontend routes
- [ ] `tech-stack.md`, `mission.md` and `roadmap.md` describe the JWT identity and list PyJWT and react-router

## G. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens one PR for both phases. ✅ goes on both roadmap phases after the merge.
