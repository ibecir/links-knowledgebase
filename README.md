# Link Manager

Link Manager is a small web app for saving links, managing them, and sharing them with other people and with teams. Every new link starts as `pending`. Later, links are sent to a RAG service so users can ask questions about them, and the app is exposed as an MCP tool.

The project is built spec-first. Start with the constitution:

- [Mission](specs/mission.md): what we are building and why
- [Tech stack](specs/tech-stack.md): the non-negotiable stack and rules
- [Roadmap](specs/roadmap.md): the order of work, in small phases

## Prerequisites

- PostgreSQL running locally on `localhost:5432` (e.g. `brew services start postgresql@17`). No Docker.
- Python 3.12+
- Node 20+

## Database

Check that the server is up:

```bash
pg_isready -h localhost -p 5432
```

Create the database (once):

```bash
createdb -h localhost -p 5432 -U becirisakovic linkmanager
```

Connect to it:

```bash
psql -h localhost -p 5432 -U becirisakovic -d linkmanager
```

Reset it (deletes all data):

```bash
dropdb -h localhost -p 5432 -U becirisakovic linkmanager
createdb -h localhost -p 5432 -U becirisakovic linkmanager
```

The backend connects with:

```
postgresql+psycopg://becirisakovic@localhost:5432/linkmanager
```

If your local user is different, replace `becirisakovic` with your own Postgres user in the commands above and in `backend/.env`.

## Backend

FastAPI + SQLAlchemy, in `backend/`. All routes are under `/api`.

Set up (once):

```bash
cd backend
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # edit DATABASE_URL if your Postgres user differs
python3 -c "import secrets; print(secrets.token_urlsafe(32))"   # paste the output as JWT_SECRET in .env
alembic upgrade head        # create or update the tables
```

The API does not start without `JWT_SECRET`: it signs the sign-in tokens.

Run `alembic upgrade head` again whenever you pull changes that add migrations.

Run the API (from `backend/`, with the venv active):

```bash
uvicorn app.main:app --reload
```

- Health check: http://localhost:8000/api/health → `{"status": "ok", "database": "ok"}` (`503` if the database is down)
- API docs: http://localhost:8000/docs
- If port 8000 is taken, add `--port 8010` (or any free port).
- Sign in: `POST /api/session` with `{"email": "ana@example.com"}` returns `{"access_token", "token_type": "bearer", "user"}` (`201` for a new user, `200` for an existing one). Every other endpoint needs the token as `Authorization: Bearer <token>`; a missing, invalid or expired token gets `401`. Tokens last 7 days (`JWT_EXPIRE_DAYS`). Sign-in needs only an email, so the token is not a security boundary.

```bash
TOKEN=$(curl -s -X POST localhost:8000/api/session -H 'Content-Type: application/json' \
     -d '{"email": "ana@example.com"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
curl localhost:8000/api/session/me -H "Authorization: Bearer $TOKEN"
```

- Links: `POST /api/links` saves a link (it starts as `pending`; the URL must be `http(s)` with a host, `422` otherwise). `GET /api/links` lists your own links, newest first (`limit` default 50, max 100; `offset` default 0):

```bash
curl -X POST localhost:8000/api/links -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"url": "https://example.com", "title": "Example"}'
curl 'localhost:8000/api/links?scope=mine&limit=20&offset=0' -H "Authorization: Bearer $TOKEN"
```

- One link: `GET`, `PATCH` and `DELETE /api/links/{id}`. `PATCH` changes only the fields you send; `"title": null` clears the title. `DELETE` returns `204`. Who may do what: anyone the link is shared with can read it, `edit` (or the owner) can change it, only the owner can delete it (`403` otherwise). A link you cannot access gets `404`.

```bash
curl localhost:8000/api/links/1 -H "Authorization: Bearer $TOKEN"
curl -X PATCH localhost:8000/api/links/1 -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"title": "New title"}'
curl -X DELETE localhost:8000/api/links/1 -H "Authorization: Bearer $TOKEN"
```

- Teams: `POST /api/teams` creates a team (you own it and are its first member). `GET /api/teams` lists the teams you belong to, each with its members (not paged). Names are 1–100 characters and unique per owner, ignoring case (`409`).
- Managing a team: renaming (`PATCH`), deleting it, and adding or removing members are owner only. Other members get `403`, and non-members get `404`. Adding an email that has never signed in creates that user. A member can remove themselves (leave), but the owner cannot leave (`400`).

```bash
curl -X POST localhost:8000/api/teams -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"name": "Study group"}'
curl localhost:8000/api/teams -H "Authorization: Bearer $TOKEN"
curl -X PATCH localhost:8000/api/teams/1 -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"name": "Reading club"}'
curl -X POST localhost:8000/api/teams/1/members -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"email": "bob@example.com"}'
curl -X DELETE localhost:8000/api/teams/1/members/2 -H "Authorization: Bearer $TOKEN"   # remove, or leave
curl -X DELETE localhost:8000/api/teams/1 -H "Authorization: Bearer $TOKEN"
```

- Every link response includes `owner_email` and your `permission` on it (`owner`, `edit` or `view`). When a link reaches you several ways (directly and through teams), the highest permission applies.
- Lists: `GET /api/links?scope=mine` (default) is your own links; `scope=shared` is other people's links shared with you, directly or through a team; `scope=team&team_id=1` is every link shared with that team (members only, `404` otherwise). All are paged the same way.
- Sharing (owner only; `view`/`edit` users get `403`): `POST /api/links/{id}/shares` with `{"email", "permission"}` or `{"team_id", "permission"}` (exactly one; a team you belong to). An email that has never signed in creates that user. A second share for the same person or team is `409`; sharing with yourself is `400`. `GET` lists the shares (not paged), `PATCH …/shares/{share_id}` changes the permission and `DELETE` revokes it.

```bash
curl -X POST localhost:8000/api/links/1/shares -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"email": "bob@example.com", "permission": "view"}'
curl -X POST localhost:8000/api/links/1/shares -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"team_id": 1, "permission": "edit"}'
curl localhost:8000/api/links/1/shares -H "Authorization: Bearer $TOKEN"
curl -X PATCH localhost:8000/api/links/1/shares/1 -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' -d '{"permission": "edit"}'
curl -X DELETE localhost:8000/api/links/1/shares/1 -H "Authorization: Bearer $TOKEN"
curl 'localhost:8000/api/links?scope=shared' -H "Authorization: Bearer $TOKEN"
curl 'localhost:8000/api/links?scope=team&team_id=1' -H "Authorization: Bearer $TOKEN"
```

Run the tests (from `backend/`, with the venv active):

```bash
pytest
```

The tests use the same local `linkmanager` database. They apply the migrations first (`alembic upgrade head`) and run each test inside a transaction that is rolled back, so they leave no data behind.

Create a migration after changing a model (from `backend/`, with the venv active):

```bash
alembic revision --autogenerate -m "add links table"
# review the new file in alembic/versions/, then:
alembic upgrade head
```

The app never creates tables itself: Alembic owns the schema.

## Frontend

React + Vite + Tailwind CSS 4, in `frontend/`. All API calls go through `src/services/api.js`.

Set up (once):

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000/api
```

Run the app (from `frontend/`, with the backend running):

```bash
npm run dev
```

- Open http://localhost:5173. Signed out, you land on `/signin`: enter any email to sign in (a new email creates a user). The status card below the form shows "API connected" when the backend is up, and "API unreachable" with a Retry button when it is not.
- After signing in, `/` shows **My links**, newest first, 20 at a time with a **Load more** button. The header shows your email and a **Switch user** button.
- **Add link** opens a modal with a URL and an optional title. `example.com` is saved as `https://example.com`; other schemes, spaces and URLs without a host are rejected before anything is sent. The new link appears at the top as `pending`. Cancel, Escape or a click outside closes the modal without saving.
- Each card has **Edit** and **Delete**. Edit opens the same form, filled in; saving updates the card in place (a blank title shows the URL instead). Delete asks for confirmation first and cannot be undone.
- The navigation bar under the header switches between **My links** (`/`), **Shared with me** (`/shared`) and **Teams** (`/teams`).
- **Share** on one of your links opens "Share link": pick a person (email) or one of your teams, choose `view` or `edit`, and press **Share**. The dialog lists the current shares; change a permission with its select, or **Revoke** it.
- **Shared with me** lists other people's links shared with you, with "Shared by …" and a `view`/`edit` badge. **Edit** appears only with `edit`; **Delete** and **Share** only on your own links.
- **Teams** lists the teams you belong to, newest first, each with its members (the owner and you are labelled). **New team** opens a modal for the name (1–100 characters, unique among your own teams ignoring case).
- **Links** on a team card opens that team's links (`/teams/{id}`): everything shared with the team, yours included.
- On a team you own you can add a member by email (someone who has never signed in is created), **Remove** other members, **Rename** the team or **Delete** it. On a team someone else owns you can only **Leave**. Deleting, removing and leaving ask for confirmation first.
- The token and user are kept in `localStorage`, so a reload keeps you signed in. When the token expires (or the database was reset), the app goes back to the sign-in page.
- If the backend runs on another port, change `VITE_API_URL` in `.env` and restart `npm run dev`.

Run the tests (they mock the API, so no backend is needed):

```bash
npm test
```

Build for production (output in `frontend/dist/`):

```bash
npm run build
```

## Workflow

Each roadmap phase follows the same steps:

1. **Branch** from `main`: `feature/phase-<N>-<short-name>`.
2. **Spec first.** Create `specs/YYYY-MM-DD-<feature-name>/` with:
   - `requirements.md`: the scope, decisions and context
   - `plan.md`: numbered task groups
   - `validation.md`: the checks that must pass before merging
3. **Build** only the current phase, following `plan.md` in order.
4. **Commit** in small, focused commits with imperative subjects (e.g. `Add link model`).
5. **One PR per phase**, merged only when every check in `validation.md` passes.
6. **On merge**, add ✅ to the phase heading in `specs/roadmap.md`.
