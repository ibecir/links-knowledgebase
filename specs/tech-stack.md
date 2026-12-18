# Tech Stack

The core stack is **non-negotiable**. Changing anything in this file requires an explicit decision recorded here first.

## Overview

| Layer           | Choice                                   |
|-----------------|------------------------------------------|
| Backend         | Python 3.12+, FastAPI                    |
| ORM             | SQLAlchemy 2.x                           |
| Validation      | Pydantic v2 (+ `pydantic-settings`)      |
| Migrations      | Alembic                                  |
| Database        | PostgreSQL 17, local install (no Docker) |
| Frontend        | React 18+ with Vite (JavaScript)         |
| State           | Zustand (user state only)                |
| Routing         | React Router v8 (`react-router`)         |
| Auth token      | JWT (HS256) with PyJWT, email-only sign-in |
| Styling         | Tailwind CSS 4 with a warm Google palette |
| Backend tests   | Pytest + FastAPI `TestClient` (on `httpx2`) |
| Frontend tests  | Vitest + React Testing Library           |
| Deployment      | Render free tier, managed by Terraform (`render-oss/render` provider) |
| CI/CD           | GitHub Actions: tests → Render deploy on every merge to `main` |
| MCP server      | Official MCP Python SDK (`mcp` 2.x, `MCPServer`), stdio transport |

## Backend

### Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py        # FastAPI app, CORS, router registration, error handlers
│   ├── config.py      # Settings loaded from env (pydantic-settings)
│   ├── database.py    # Engine, SessionLocal, Base, get_db dependency
│   ├── models/        # SQLAlchemy models
│   ├── schemas/       # Pydantic request/response models
│   ├── routers/       # HTTP endpoints, thin: validate → call service → respond (deps.py: shared dependencies)
│   └── services/      # Business logic and DB access
├── alembic/           # Migrations
├── alembic.ini
├── tests/
├── requirements.txt
└── .env.example
```

### Rules

- **JSON only.** Every response, including errors, is JSON.
- **Errors.** Use meaningful status codes: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `500`. Errors have a consistent shape: `{"detail": "<message>"}`.
- **Pydantic** for every request body and response (`response_model` on each route).
- **SQLAlchemy** for all DB access. No raw SQL in routers.
- **Alembic** owns the schema. No `Base.metadata.create_all()` in the app.
- **CORS** middleware allows the frontend origin from config (`CORS_ORIGINS`).
- **API prefix.** All routers are mounted under `/api` (e.g. `GET /api/health`, `POST /api/links`).
- **Layering.** Routers stay thin and logic lives in `services/`. This is where the RAG client will be added later.
- **Identity.** Sign-in is email-only: `POST /api/session` with `{email}` gets or creates the user and returns a JWT (`access_token`, HS256, signed with `JWT_SECRET`, valid `JWT_EXPIRE_DAYS` = 7 days, `sub` = the user id). Every other request sends `Authorization: Bearer <token>`, read by one `get_current_user` dependency (`routers/deps.py`), which looks the user up. A missing, malformed, expired or wrongly signed token, or one for a user that no longer exists, gets `401` with `WWW-Authenticate: Bearer`. There is no refresh token and no server-side logout. The token is not a security boundary: anyone can sign in with any email (see `mission.md`). Emails are trimmed and stored lowercased, and are validated with one simple regex in `services/users.py` (no `email-validator` dependency).
- **Access control.** All link permission checks go through one module, `services/access.py`, which returns `owner`, `edit`, `view` or none: the owner, otherwise the highest of the user's direct share and the shares of every team they belong to, worked out on each request. A link the user cannot access gets `404` (so its existence is not revealed). An action above the user's permission gets `403`: `view` cannot edit, and only `owner` can delete, share or revoke.
- **Sharing.** Share logic lives in `services/shares.py`. A share targets exactly one user (by email, created if needed) or one team the sharer belongs to (`404` otherwise). Sharing with yourself gets `400`. Every link response includes `owner_email` and the caller's `permission`.
- **Conflicts.** A duplicate team member, a duplicate team name for the same owner, or a duplicate share gets `409`.
- **Teams.** Team logic lives in `services/teams.py`. A team the user is not a member of gets `404`; an owner-only action (rename, delete, add a member, remove someone else) by another member gets `403`. Team names are trimmed, 1–100 characters and unique per owner ignoring case. Every team response includes its members (`{id, email}`, ordered by email).
- **Links.** URLs are trimmed and then stored exactly as typed. They are valid when they are at most 2048 characters, contain no spaces, use `http` or `https` and have a host, checked with `urllib.parse` in `services/links.py` (no `HttpUrl`, which rewrites the URL). Titles are optional, trimmed, at most 500 characters, and a blank title becomes `null`.
- **Updates.** `PATCH` is a partial update: fields left out are not changed, and a body that changes nothing gets `422`. `DELETE` returns `204` with no body (the only response that is not JSON).
- **Paging.** List endpoints take `limit` (default 50, 1–100) and `offset` (default 0) and return a bare JSON array, newest first. The exceptions are `GET /api/teams` (a user belongs to few teams) and `GET /api/links/{id}/shares` (a link has few shares), which are not paged. `GET /api/links` takes `scope=mine|shared|team` (`team` needs `team_id`).

### Data model (v1)

| Table          | Columns                                                                 |
|----------------|-------------------------------------------------------------------------|
| `users`        | `id`, `email` (unique), `created_at`                                    |
| `links`        | `id`, `url`, `title`, `status`, `owner_id` → users, `created_at`, `updated_at` |
| `teams`        | `id`, `name`, `owner_id` → users, `created_at`                          |
| `team_members` | `team_id` → teams, `user_id` → users (composite PK)                     |
| `link_shares`  | `id`, `link_id` → links, `user_id` → users *or* `team_id` → teams, `permission` (`view`/`edit`), `created_at` |

- `link_shares` has a CHECK constraint so that exactly one of `user_id`/`team_id` is set (`ck_link_shares_one_target`), a CHECK on `permission` (`ck_link_shares_permission`), unique constraints on `(link_id, user_id)` and `(link_id, team_id)`, and indexes on `user_id` and `team_id`. All three foreign keys use `ON DELETE CASCADE`.
- Deleting a link or a team cascades to its shares and memberships.
- `links`: `url` is `varchar(2048)`, `title` is `varchar(500)` (nullable), `status` is `varchar(20)` (default `pending`) guarded by the CHECK constraint `ck_links_status`. The CHECK allows only `pending` until Phase 22 widens it to `processing`, `ready` and `failed`. `owner_id` is indexed and uses `ON DELETE CASCADE`. `updated_at` is set by the DB on insert and by SQLAlchemy (`onupdate`) on every update. The same owner may save a URL more than once.
- `teams`: `name` is `varchar(100)`; `owner_id` uses `ON DELETE CASCADE`; the unique index `uq_teams_owner_lower_name` on `(owner_id, lower(name))`. `team_members`: both keys use `ON DELETE CASCADE`, and `user_id` is indexed. The owner is always a member.

### `.env.example`

```
DATABASE_URL=postgresql+psycopg://becirisakovic@localhost:5432/linkmanager
CORS_ORIGINS=http://localhost:5173
```

## Frontend

### Structure

```
frontend/
├── src/
│   ├── components/    # Reusable UI pieces (LinkCard, LinkForm, StatusBadge, ShareDialog…)
│   ├── pages/         # Route-level screens (SignIn, Links, SharedWithMe, Teams, TeamDetail)
│   ├── hooks/         # Data hooks (useLinks, useTeams, useShares) that handle loading/error
│   ├── services/
│   │   └── api.js     # ALL API calls live here, nowhere else
│   ├── context/       # Zustand store(s): userStore.js
│   └── App.jsx
├── package.json
└── .env.example
```

### Rules

- **Zustand** for user state (the JWT and the signed-in user), persisted to `localStorage`. Server data lives in hooks, not in a global store.
- **One API file.** `src/services/api.js` is the only module that calls `fetch`. It adds `Authorization: Bearer <token>`, signs the user out on a `401`, and normalizes errors.
- **Routing.** `react-router` with `/signin`, `/` (My links), `/shared` (Shared with me), `/teams` (Teams) and `/teams/:teamId` (a team's links), with navigation links to the first three; signed-out users are redirected to `/signin`.
- **Async states.** Every async operation shows a loading state and a readable error state.
- **Mobile-first.** Write base styles for small screens and add `sm:`/`md:` breakpoints to scale up.
- **Minimal UI.** No component library, no animations beyond simple transitions.
- **Dialogs.** Modals use the native `<dialog>` element (`showModal()`) through one `components/Modal.jsx`, which gives focus trapping, Escape and an inert background without a library.
- **Link form.** A URL typed without a scheme gets `https://` added before it is checked; the client-side check mirrors the API rule, and the API stays the authority.

### `.env.example`

```
VITE_API_URL=http://localhost:8000/api
```

## Styling: warm Google palette

The palette is warm-led: a cream background, with red and yellow driving the UI. Green and blue are used only for meaning (statuses and info).

| Token         | Hex       | Use                                     |
|---------------|-----------|-----------------------------------------|
| `cream`       | `#FFF8F0` | Page background                         |
| `surface`     | `#FFFFFF` | Cards, inputs                           |
| `ink`         | `#3C2F2F` | Primary text (warm dark brown)          |
| `muted`       | `#8A7B73` | Secondary text, borders                 |
| `primary`     | `#EA4335` | Google Red: primary buttons, focus, `owner` |
| `accent`      | `#FBBC05` | Google Yellow: highlights, `pending`    |
| `success`     | `#34A853` | Google Green: `ready`, `edit` badge     |
| `info`        | `#4285F4` | Google Blue: `processing`, links, `view` badge |

The status badges are `pending` in yellow, `processing` in blue, `ready` in green and `failed` in red. Define these tokens once, in `src/index.css` under Tailwind's `@theme`, and use only the tokens, never raw hex values in components.

## Infrastructure and tooling

- **No Docker.** PostgreSQL runs locally on `localhost:5432` (e.g. Homebrew). The backend runs with `uvicorn` and the frontend with `npm run dev`.
- **Tests:** backend `pytest` with FastAPI's `TestClient`, which runs on `httpx2` (Starlette 1.10 deprecated plain `httpx` for it; changed 2026-12-10) on the same local `linkmanager` database (no separate test DB). The test session runs `alembic upgrade head` first, and each test runs inside a transaction that is rolled back, so no data is left behind, frontend `vitest`.
- A root `README.md` gives the run instructions for the DB, backend and frontend.

## Deployment (added 2026-12-11, Phase 20)

- **Render, free tier**, described in Terraform (≥ 1.6) in `infra/`, with the `render-oss/render` provider and `hashicorp/random`. Nothing is created by hand in the Render dashboard except the account, the GitHub connection and the API key.
- **Production database (changed 2026-12-17, Phase 20c): DigitalOcean Managed PostgreSQL 18**, created outside Terraform and reached over TLS (`sslmode=require`). Its connection string is the Terraform variable `database_url`, set in the gitignored `infra/terraform.tfvars`. Without it, the API uses the Render database, which stays as a fallback.
- Three resources in one region: a **Render Postgres 17** database (`plan = "free"`, the fallback), the API as a **web service** on the native Python runtime (`plan = "free"`, `root_directory = "backend"`) and the app as a **static site** (`root_directory = "frontend"`, `publish_path = "dist"`, rewrite `/*` → `/index.html` for `react-router`). Still **no Docker**.
- Releases come from CI, not from Render: `auto_deploy = false` (changed 2026-12-11, Phase 20b). See **CI/CD** below.
- Free plans have no pre-deploy command, so the API's start command runs `alembic upgrade head` before `uvicorn`.
- Terraform wires the settings: `DATABASE_URL` (`database_url`, or else the Render database's internal connection string, rewritten to `postgresql+psycopg://`), `JWT_SECRET` (`random_password`), `CORS_ORIGINS` (the app URL) and `VITE_API_URL` (the API URL + `/api`, baked in at build time).
- Credentials come from `RENDER_API_KEY` and `RENDER_OWNER_ID` in the shell. The Terraform state is local and gitignored, because it holds the database password and the JWT secret. `terraform apply` runs by hand, never in CI.
- Free-tier limits we accept: the API sleeps after 15 minutes idle (about a minute to wake), and the free database expires 30 days after creation (it can be recreated with `terraform apply -replace=render_postgres.db`).

## CI/CD (added 2026-12-11, Phase 20b)

- **GitHub Actions**, one workflow: `.github/workflows/deploy.yml`.
- **Pull requests:** backend `pytest` and frontend `vitest` + `vite build`; `terraform fmt -check` and `validate` (no state, no credentials). Nothing is changed.
- **Merge to `main`:** the same checks, then a deploy of that exact commit (`github.sha`) for the API and then the app through Render's API (`POST /v1/services/{id}/deploys`), waiting until both are `live` and `GET /api/health` answers. A failed check stops the deploy, so broken code never ships. Runs never overlap (`concurrency`).
- **No Terraform runs in CI** and the state stays local (decided 2026-12-11: HCP Terraform is unavailable, and infrastructure changes are rare). Infrastructure changes are applied by hand with `terraform apply`; code releases go through CI.
- **Test database in CI:** a `postgres:17` service container on the runner. That is CI only; local development still has no Docker.
- **Secret:** `RENDER_API_KEY`. **Variables** (not secret, from `terraform output`): `RENDER_API_SERVICE_ID`, `RENDER_APP_SERVICE_ID`, `API_URL`, `APP_URL`.

## MCP (added 2026-12-18, Phase 21)

- **SDK:** the official MCP Python SDK, `mcp` 2.x (`from mcp.server import MCPServer`). Not the separate `fastmcp` package.
- **Transport:** stdio only. The server is a local process started by the MCP client with `python -m app.mcp_server` from `backend/`, and it uses the same `DATABASE_URL` as the API. It is not deployed to Render.
- **Identity:** every tool takes the user's `email`, the same email-only identity as sign-in (not a security boundary, see `mission.md`). The user is fetched or created, as on sign-in.
- **Layering:** `mcp_server.py` is a thin layer like a router: validate the input with the existing schemas, call `services/`, and return the API's response shapes (`LinkRead`, `TeamRead`, `ShareRead`). Access goes through `services/access.py`.
- **Errors:** anticipated failures raise `ToolError` with the same messages as the API (for example "Link not found", "Only the owner can share this link"), so the model sees `is_error: true` and can correct itself.
- **Tests:** the SDK's in-memory `Client`, on the same rolled-back test session as the API tests.

## Explicitly not used

- Password auth, OAuth, refresh tokens, email verification
- Docker or Docker Compose for local development
- Redux, MobX, React Query or any other state or data library beyond Zustand
- UI component libraries (MUI, Chakra…)
- TypeScript (we stay with plain JS to keep it simple)
