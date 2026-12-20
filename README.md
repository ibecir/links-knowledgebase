# Link Manager

Link Manager is a small web app for saving links, managing them, and sharing them with other people and with teams. Every new link starts as `pending`. Later, links are sent to a RAG service so users can ask questions about them, and the app is exposed as an MCP tool.

v1 (this version) has:
- **Links:** add, edit and delete your own links
- **Teams:** create a team, add and remove members by email, rename, delete or leave it
- **Sharing:** share a link with a person or a team as `view` or `edit`; see **Shared with me** and each team's links

Sign-in is email-only: no passwords. Anyone can sign in as any email, so this is not a security boundary (see the mission).

The project is built spec-first. Start with the constitution:

- [Mission](specs/mission.md): what we are building and why
- [Tech stack](specs/tech-stack.md): the non-negotiable stack and rules
- [Roadmap](specs/roadmap.md): the order of work, in small phases

## Prerequisites

- PostgreSQL 17 running locally on `localhost:5432` (e.g. `brew install postgresql@17 && brew services start postgresql@17`). No Docker.
- Python 3.12+ (the commands below use `python3.13`)
- Node 20+

## Quick start

Run these in order, from the repository root. The commands use the Postgres user `becirisakovic`: replace it with your own (usually your login name) here and in `backend/.env`.

### 1. Database

```bash
pg_isready -h localhost -p 5432                      # "accepting connections"
createdb -h localhost -p 5432 -U becirisakovic linkmanager
```

### 2. Backend: install, configure, migrate

```bash
cd backend
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python3 -c "import secrets; print(secrets.token_urlsafe(32))"   # paste this as JWT_SECRET in .env
alembic upgrade head                                            # creates the tables
```

The API does not start without `JWT_SECRET`: it signs the sign-in tokens. Run `alembic upgrade head` again whenever you pull changes that add migrations.

### 3. Backend: run

```bash
uvicorn app.main:app --reload            # from backend/, venv active
```

Check http://localhost:8000/api/health → `{"status": "ok", "database": "ok"}`. The API docs are at http://localhost:8000/docs.

### 4. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env                     # VITE_API_URL=http://localhost:8000/api
npm run dev
```

Open http://localhost:5173. The sign-in page shows "API connected" when the frontend can reach the backend.

### 5. Tests

```bash
cd backend && pytest                     # venv active; uses the local database and leaves no data behind
cd ../frontend && npm test               # mocks the API; no backend needed
```

## Use with an MCP client (Claude Code)

The backend includes an MCP server (`backend/app/mcp_server.py`), so an AI assistant can save, list and share links for you. It runs locally over stdio and uses the same database as the API (`DATABASE_URL` in `backend/.env`).

| Tool | What it does |
|---|---|
| `add_link(email, url, title?)` | Save a link |
| `list_links(email, scope, team_id?, limit?)` | `mine`, `shared` or `team` links, newest first |
| `share_link(email, link_id, permission, share_with_email? \| team_id?)` | Share your own link with a person or a team |
| `list_teams(email)` | Your teams and their members |

Every tool acts as the user whose `email` you pass, with the same permissions as in the web app.

Add it to Claude Code once (from the repository root; the absolute paths let Claude Code start it from any folder):

```bash
claude mcp add --transport stdio --env PYTHONPATH="$PWD/backend" link-manager \
  -- "$PWD/backend/.venv/bin/python" -m app.mcp_server
```

Then, in Claude Code, run `/mcp` to check that `link-manager` is connected, and try:

> Save https://modelcontextprotocol.io as "MCP docs" for ana@example.com, then list her links.

To check the server without an assistant, run its tests: `cd backend && pytest tests/test_mcp_server.py`.

## Demo script

Two people, **Ana** and **Bob**, and one team. Use a normal window for Ana and a **private window** for Bob: each window keeps its own sign-in, so both can be signed in at once. (In one window, **Switch user** works too.)

1. **Ana signs in** with `ana@example.com`. On **My links**, **Add link** twice:
   - `react.dev/learn` with the title `React docs` (the `https://` is added for you)
   - `fastapi.tiangolo.com` with no title
2. **Ana creates a team.** **Teams** → **New team** → `Study group`. On its card, add `bob@example.com` as a member (Bob does not need to have signed in yet).
3. **Ana shares.** Back on **My links**:
   - **Share** on *React docs* → Person `bob@example.com`, `view` → **Share**
   - **Share** on the FastAPI link → Team `Study group`, `edit` → **Share**
4. **Bob signs in** (private window) with `bob@example.com`.
   - **Shared with me** shows both links, "Shared by ana@example.com": *React docs* with a `view` badge and no buttons, and the FastAPI link with an `edit` badge and only **Edit**.
   - **Edit** the FastAPI link and give it the title `FastAPI tutorial`.
   - **Teams** shows *Study group* (owned by Ana) with only **Links** and **Leave**. **Links** shows the FastAPI link.
5. **Ana reloads My links:** the FastAPI link now has Bob's title. Ana can **Delete** it, Bob cannot.
6. **Bob leaves the team.** **Teams** → **Leave** → confirm. **Shared with me** now shows only *React docs*: the FastAPI link came through the team.
7. **Ana revokes.** **Share** on *React docs* → **Revoke** next to `bob@example.com`. After a reload, Bob's **Shared with me** says "Nothing shared with you yet."

Clean up afterwards:

```bash
psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com')"
```

Deleting a user deletes their links, teams and shares too.

## Running on other ports

The defaults are the API on `8000` and the app on `5173`. If either port is taken:

1. Start the API on another port: `uvicorn app.main:app --reload --port 8010`
2. Start the app on another port: `npm run dev -- --port 5174`
3. Point the app at the API: `VITE_API_URL=http://localhost:8010/api` in `frontend/.env`
4. Allow the app's address in the API: `CORS_ORIGINS=http://localhost:5174` in `backend/.env` (comma-separated for several)
5. Restart both (Vite and the API read `.env` only at start)

## Deploy to Render (Terraform)

The `infra/` folder describes the whole deployment in Terraform, on Render's free tier: a PostgreSQL 17 database, the API (FastAPI on Render's Python runtime) and the app (a static site). No Docker. You run `terraform apply` by hand for infrastructure changes; every merge to `main` is tested and deployed by GitHub Actions (see [CI/CD](#cicd-github-actions)). Render does not deploy on its own.

### One-time setup
1. Create a [Render](https://render.com) account and connect GitHub (**Account settings → Git**), granting access to this repository.
2. Create an API key: **Account settings → API keys**.
3. Find your owner id: the `tea-…` id in the workspace URL or **Workspace settings** (or `usr-…` for a personal account).
4. Install Terraform: `brew install terraform` (1.6 or newer).

### Create everything
```bash
export RENDER_API_KEY=rnd_...      # never commit these
export RENDER_OWNER_ID=tea-...
cd infra
terraform init
terraform plan                     # 4 resources to add: db, JWT secret, api, app
terraform apply
```
`apply` prints `app_url`, `api_url` and `cors_origin`. The first build takes a few minutes; watch it in the Render dashboard.

To change a default (name prefix, region, repo, branch), copy `terraform.tfvars.example` to `terraform.tfvars` and edit it.

### Check it
```bash
curl <api_url>/api/health   # {"status":"ok","database":"ok"}
```
Open `app_url`, sign in, add a link, then reload `/teams` to check that deep links work. A second `terraform plan` should show no changes.

**If `app_url` and `cors_origin` differ** (Render added a suffix because the name was taken), the browser will report a CORS error. Set `frontend_url = "<app_url>"` in `terraform.tfvars` and run `terraform apply` again. Or pick a unique `name_prefix`.

### How the settings are wired
| Setting | Where it comes from |
|---|---|
| `DATABASE_URL` | `database_url` (DigitalOcean) if set, else the Render database's internal connection string; rewritten to `postgresql+psycopg://` |
| `JWT_SECRET` | `random_password`, generated once and kept in the state |
| `CORS_ORIGINS` | the app's URL (`frontend_url`) |
| `VITE_API_URL` | the API's URL + `/api`, baked in when the app is built |

Migrations run on every API start (`alembic upgrade head && uvicorn …`), because free plans have no pre-deploy command.

The state (`infra/terraform.tfstate`) is local and gitignored: it holds the database password and the JWT secret. Keep it (and back it up); without it Terraform no longer knows the resources. CI never runs Terraform, so it does not need the state.

### Production database (DigitalOcean)
The live data is in a DigitalOcean PostgreSQL database, created outside Terraform. Its connection string goes in `infra/terraform.tfvars` (gitignored, never commit it):
```hcl
database_url = "postgresql://USER:PASSWORD@HOST:25060/defaultdb?sslmode=require"
```
**Without this line the API uses the Render database**, so keep the file on any machine that runs `terraform apply`. If the DigitalOcean cluster restricts its **trusted sources**, add the API's outbound IP addresses (Render → the API service → **Connect → Outbound**).

**Switching:** remove (or restore) the line and run `terraform apply`. Each database keeps its own data; nothing is synced. To copy the data into a target that has no Link Manager tables yet:
```bash
pg_dump -Fc --no-owner --no-acl "$SOURCE_URL" -f link-manager.dump
pg_restore --no-owner --no-acl --single-transaction -d "$TARGET_URL" link-manager.dump
```
The Render database accepts outside connections only from addresses on its allow list (Render → the database → **Networking**).

### Free-tier limits
- The API sleeps after 15 minutes without traffic; the first request then takes about a minute.
- The Render database (the fallback) has 1 GB and no backups, and **expires 30 days after creation** (deleted after 14 more days). Render emails you before. To start over with an empty database: `terraform apply -replace=render_postgres.db`.
- One free database per Render workspace.

### Tear down
```bash
cd infra && terraform destroy
```

## CI/CD (GitHub Actions)

`.github/workflows/deploy.yml` runs on every pull request and every push to `main`:

| Job | Pull request | Merge to `main` |
|---|---|---|
| `test` | `pytest` (against a PostgreSQL 17 service), `npm test`, `npm run build` | same |
| `terraform-check` | `terraform fmt -check` and `validate` (no state, no credentials) | same |
| `deploy` | — | deploys the merged commit to the API, then the app, waits until both are live, then checks `/api/health` |

`deploy` runs only if both checks passed, so a failing test ships nothing. Terraform never runs `apply` in CI: infrastructure changes stay a manual `terraform apply` on your machine.

### One-time setup
1. Turn off Render's own auto-deploy and add the id outputs:
   ```bash
   cd infra
   terraform plan    # only auto_deploy true → false on the api and the app, plus two new outputs
   terraform apply
   terraform output  # values for step 2
   ```
2. GitHub → Settings → Secrets and variables → Actions:
   - Secret: `RENDER_API_KEY`
   - Variables (not secret): `RENDER_API_SERVICE_ID` = `api_service_id`, `RENDER_APP_SERVICE_ID` = `app_service_id`, `API_URL` = `api_url`, `APP_URL` = `app_url`
3. Optional: protect `main` and require the `test` and `terraform-check` checks before merging.

If you ever recreate a service (`terraform destroy`, a new `name_prefix`), update the variables from `terraform output`.

### Deploying by hand
Re-run the latest workflow on `main` (Actions → Test and deploy → Re-run all jobs), or deploy one service from your machine:
```bash
RENDER_API_KEY=rnd_... .github/scripts/render-deploy.sh "$(cd infra && terraform output -raw api_service_id)" "$(git rev-parse origin/main)"
```

## Reference

### Database

```bash
psql -h localhost -p 5432 -U becirisakovic -d linkmanager                  # connect
dropdb -h localhost -p 5432 -U becirisakovic linkmanager && \
  createdb -h localhost -p 5432 -U becirisakovic linkmanager               # reset (deletes all data), then alembic upgrade head
```

The backend connects with `postgresql+psycopg://becirisakovic@localhost:5432/linkmanager` (`DATABASE_URL` in `backend/.env`).

Create a migration after changing a model (from `backend/`, venv active):

```bash
alembic revision --autogenerate -m "add links table"
# review the new file in alembic/versions/, then:
alembic upgrade head
```

The app never creates tables itself: Alembic owns the schema. The backend tests apply the migrations first and run each test inside a transaction that is rolled back.

### API

FastAPI + SQLAlchemy, in `backend/`. All routes are under `/api`; the examples assume port 8000.

- Health check: http://localhost:8000/api/health → `{"status": "ok", "database": "ok"}` (`503` if the database is down)
- API docs: http://localhost:8000/docs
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

### App

React + Vite + Tailwind CSS 4, in `frontend/`. All API calls go through `src/services/api.js`.

- Open http://localhost:5173. Signed out, you land on `/signin`: enter any email to sign in (a new email creates a user). The status card below the form shows "API connected" when the backend is up, and "API unreachable" with a Retry button when it is not.
- After signing in, `/` shows **My links**, newest first, 20 at a time with a **Load more** button. The header shows your email and a **Switch user** button.
- **Add link** opens a modal with a URL and an optional title. `example.com` is saved as `https://example.com`; other schemes, spaces and URLs without a host are rejected before anything is sent. The new link appears at the top as `pending`. Cancel, Escape or a click outside closes the modal without saving.
- Each card has **Edit** and **Delete**. Edit opens the same form, filled in; saving updates the card in place (a blank title shows the URL instead). Delete asks for confirmation first and cannot be undone.
- On a phone the header shows "Signed in as …" on its own line. The navigation bar under the header switches between **My links** (`/`), **Shared with me** (`/shared`) and **Teams** (`/teams`).
- **Share** on one of your links opens "Share link": pick a person (email) or one of your teams, choose `view` or `edit`, and press **Share**. The dialog lists the current shares; change a permission with its select, or **Revoke** it.
- **Shared with me** lists other people's links shared with you, with "Shared by …" and a `view`/`edit` badge. **Edit** appears only with `edit`; **Delete** and **Share** only on your own links.
- **Teams** lists the teams you belong to, newest first, each with its members (the owner and you are labelled). **New team** opens a modal for the name (1–100 characters, unique among your own teams ignoring case).
- **Links** on a team card opens that team's links (`/teams/{id}`): everything shared with the team, yours included.
- On a team you own you can add a member by email (someone who has never signed in is created), **Remove** other members, **Rename** the team or **Delete** it. On a team someone else owns you can only **Leave**. Deleting, removing and leaving ask for confirmation first.
- The token and user are kept in `localStorage`, so a reload keeps you signed in. When the token expires (or the database was reset), the app goes back to the sign-in page.
- On other ports, see [Running on other ports](#running-on-other-ports).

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
