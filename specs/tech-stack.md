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
| Styling         | Tailwind CSS 4 with a warm Google palette |
| Backend tests   | Pytest + FastAPI `TestClient`            |
| Frontend tests  | Vitest + React Testing Library           |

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
- **Errors.** Use meaningful status codes: `200`, `201`, `204`, `400`, `404`, `422`, `500`. Errors have a consistent shape: `{"detail": "<message>"}`.
- **Pydantic** for every request body and response (`response_model` on each route).
- **SQLAlchemy** for all DB access. No raw SQL in routers.
- **Alembic** owns the schema. No `Base.metadata.create_all()` in the app.
- **CORS** middleware allows the frontend origin from config (`CORS_ORIGINS`).
- **API prefix.** All routers are mounted under `/api` (e.g. `GET /api/health`, `POST /api/links`).
- **Layering.** Routers stay thin and logic lives in `services/`. This is where the RAG client will be added later.
- **Identity.** The user's email comes in the `X-User-Email` request header, read by one `get_current_user` dependency. A request without it gets `400`, and an invalid email gets `422`. An unknown valid email gets or creates the user. Emails are trimmed and stored lowercased, and are validated with one simple regex in `services/users.py` (no `email-validator` dependency).
- **Access control.** All link permission checks go through one module, `services/access.py`, which returns `owner`, `edit`, `view` or none. A link the user cannot access gets `404` (so its existence is not revealed). An action above the user's permission gets `403`.
- **Conflicts.** A duplicate team member or a duplicate share gets `409`.
- **Links.** URLs are trimmed and then stored exactly as typed. They are valid when they are at most 2048 characters, contain no spaces, use `http` or `https` and have a host, checked with `urllib.parse` in `services/links.py` (no `HttpUrl`, which rewrites the URL). Titles are optional, trimmed, at most 500 characters, and a blank title becomes `null`.
- **Updates.** `PATCH` is a partial update: fields left out are not changed, and a body that changes nothing gets `422`. `DELETE` returns `204` with no body (the only response that is not JSON).
- **Paging.** List endpoints take `limit` (default 50, 1–100) and `offset` (default 0) and return a bare JSON array, newest first.

### Data model (v1)

| Table          | Columns                                                                 |
|----------------|-------------------------------------------------------------------------|
| `users`        | `id`, `email` (unique), `created_at`                                    |
| `links`        | `id`, `url`, `title`, `status`, `owner_id` → users, `created_at`, `updated_at` |
| `teams`        | `id`, `name`, `owner_id` → users, `created_at`                          |
| `team_members` | `team_id` → teams, `user_id` → users (composite PK)                     |
| `link_shares`  | `id`, `link_id` → links, `user_id` → users *or* `team_id` → teams, `permission` (`view`/`edit`), `created_at` |

- `link_shares` has a CHECK constraint so that exactly one of `user_id`/`team_id` is set, and unique constraints on `(link_id, user_id)` and `(link_id, team_id)`.
- Deleting a link or a team cascades to its shares and memberships.
- `links`: `url` is `varchar(2048)`, `title` is `varchar(500)` (nullable), `status` is `varchar(20)` (default `pending`) guarded by the CHECK constraint `ck_links_status`. The CHECK allows only `pending` until Phase 20 widens it to `processing`, `ready` and `failed`. `owner_id` is indexed and uses `ON DELETE CASCADE`. `updated_at` is set by the DB on insert and by SQLAlchemy (`onupdate`) on every update. The same owner may save a URL more than once.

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

- **Zustand** for user state (the signed-in email), persisted to `localStorage`. Server data lives in hooks, not in a global store.
- **One API file.** `src/services/api.js` is the only module that calls `fetch`. It adds `X-User-Email` and normalizes errors.
- **Async states.** Every async operation shows a loading state and a readable error state.
- **Mobile-first.** Write base styles for small screens and add `sm:`/`md:` breakpoints to scale up.
- **Minimal UI.** No component library, no animations beyond simple transitions.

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
- **Tests:** backend `pytest` on the same local `linkmanager` database (no separate test DB). The test session runs `alembic upgrade head` first, and each test runs inside a transaction that is rolled back, so no data is left behind, frontend `vitest`.
- A root `README.md` gives the run instructions for the DB, backend and frontend.

## Explicitly not used

- Password auth, OAuth, JWT
- Docker or Docker Compose for local development
- Redux, MobX, React Query or any other state or data library beyond Zustand
- UI component libraries (MUI, Chakra…)
- TypeScript (we stay with plain JS to keep it simple)
