# Roadmap

The work is ordered in very small phases. Each phase is a thin slice that can be demoed. Finish one phase, including its tests, before starting the next.

v1 is **Phases 0–19**: links, teams and sharing. Phase 20 deploys v1 to Render and Phase 20b automates that deploy with GitHub Actions. Phase 21 exposes the app to AI assistants over MCP, and Phases 22 and later cover the RAG knowledge base. (Replanned 2026-12-18: MCP moved ahead of RAG, because it needs only the v1 services; the `ask` tool joins Phase 26.)

## Foundation

### Phase 0: Repository skeleton ✅
- Root `README.md`, `.gitignore`, this `specs/` folder
- A local PostgreSQL database `linkmanager` (no Docker), with setup steps in the README

### Phase 1: Backend skeleton ✅
- FastAPI app with the agreed folder structure
- `config.py` (env settings), `database.py` (engine and session), CORS middleware
- `GET /api/health` returns `{"status": "ok", "database": "ok"}` (checks the DB; `503` if it is down)
- `requirements.txt`, `.env.example`, a first pytest test for `/health`

### Phase 2: Frontend skeleton ✅
- Vite + React app with the agreed folder structure
- Tailwind with the warm Google palette tokens
- `services/api.js` calls `/health` and the page shows "API connected"
- `.env.example`, a first Vitest test

## Users and links

### Phase 3: User model and sign-in ✅
- Alembic set up. `User` model: `id`, `email` (unique, lowercased), `created_at`
- `POST /api/session` with `{email}` gets or creates the user and returns it (`201` new, `200` existing, `422` on an invalid email)
- A `get_current_user` dependency reads `X-User-Email` (`400` when it is missing), used by `GET /api/session/me` (replaced by a JWT bearer token in Phase 7)

### Phase 4: Link model ✅
- `Link` model: `id`, `url`, `title` (optional), `status` (default `pending`), `owner_id` → users, `created_at`, `updated_at`
- Migration applied

### Phase 5: Create and list own links (API) ✅
- `POST /api/links` returns `201` with status `pending`
- `GET /api/links?scope=mine` lists the current user's own links, newest first (`scope` defaults to `mine`; `limit`/`offset` paging)
- URL validation (`422` on a bad URL)

### Phase 6: Read, update and delete own links (API) ✅
- `GET /api/links/{id}`, `PATCH /api/links/{id}` (partial: `url` and/or `title`; `{}` is `422`; `title: null` clears it), `DELETE /api/links/{id}` (`204`)
- `404` for a missing link or one the user cannot access
- Tests for each endpoint

## Core UI

### Phase 7: Email sign-in ✅
- `POST /api/session` returns a JWT; every request sends `Authorization: Bearer <token>` instead of `X-User-Email` (`401` when it is missing, invalid or expired)
- Zustand `userStore` (token and user) persisted to `localStorage`; `react-router` with `/signin` and `/`
- A "Sign in with your email" page and a "Switch user" action; `api.js` sends the token and signs out on `401`

### Phase 8: My links list UI ✅
- A `useLinks` hook with loading, error and empty states
- A mobile-first list of `LinkCard`s with a `StatusBadge`

### Phase 9: Add link UI ✅
- An "Add link" button opens a `LinkForm` in a modal, with client-side URL validation (`https://` is added when there is no scheme); the new link appears at the top as `pending`

### Phase 10: Edit and delete UI ✅
- Edit the title or URL in the same modal `LinkForm` used for adding, and delete after a confirmation modal
- Loading and error feedback on each action

## Teams

### Phase 11: Team model and create/list (API) ✅
- `Team` model (`id`, `name`, `owner_id`, `created_at`) and `TeamMember` model (`team_id`, `user_id`). The owner is added as a member.
- Team names are trimmed, 1–100 characters and unique per owner ignoring case (`409`)
- `POST /api/teams` (`201`) and `GET /api/teams` (teams the user belongs to, newest first, not paged). Each team includes its members (`{id, email}`).

### Phase 12: Team management (API) ✅
- `PATCH /api/teams/{id}` (rename) and `DELETE /api/teams/{id}`: owner only (`403` for other members, `404` for non-members)
- `POST /api/teams/{id}/members` with `{email}` gets or creates the user (owner only, `409` if they are already a member)
- `DELETE /api/teams/{id}/members/{user_id}`: the owner removes anyone, a member removes only themselves (leave). The owner cannot leave (`400`).

### Phase 13: Teams UI ✅
- A Teams page at `/teams` (linked from the header): create a team, see your teams as cards with their members
- For the owner: add a member by email (inline), remove members, rename or delete the team. For members: leave. Deleting, removing and leaving are confirmed in a modal.

## Sharing

### Phase 14: Share with a user (API) ✅
- `LinkShare` model: `link_id`, `user_id` *or* `team_id` (exactly one), `permission` (`view` | `edit`)
- `POST /api/links/{id}/shares` with `{email, permission}` (owner only; the user is created if needed; sharing with yourself is `400`)
- `GET /api/links/{id}/shares` (not paged) and `DELETE /api/links/{id}/shares/{share_id}` (owner only)

### Phase 15: Share with a team (API) ✅
- `POST /api/links/{id}/shares` also accepts `{team_id, permission}` (exactly one of `email`/`team_id`). The sharer must be a member of the team (`404` otherwise).
- `409` when the same user or team already has a share; `PATCH /api/links/{id}/shares/{share_id}` changes its permission

### Phase 16: Access rules ✅
- One `services/access.py` that works out a user's permission on a link: `owner` > `edit` > `view` > none
- `GET`, `PATCH` and `DELETE /api/links/{id}` and the share endpoints use it: `edit` may change the title or URL, and only `owner` may delete or share (`403`)
- Tests cover direct shares, team shares, overlapping shares and leaving a team (access is lost)

### Phase 17: Shared link lists (API) ✅
- `GET /api/links?scope=shared` returns other people's links shared with the user, directly or through any team
- `GET /api/links?scope=team&team_id=…` returns every link shared with that team (members only)
- Each link in a response includes `owner_email` and the caller's `permission`

### Phase 18: Sharing UI ✅
- Navigation: **My links**, **Shared with me**, **Teams**; each team card links to its team links (`/teams/{id}`)
- A Share dialog on owned links: pick a person (email) or a team, choose `view`/`edit`, see and change or revoke current shares
- Edit controls appear only when the caller's permission is `edit` or `owner`; Delete and Share only for `owner`
- Phases 14–18 ship on one branch and one PR

### Phase 19: v1 polish and run instructions ✅
- Responsive check on a phone and a desktop, empty-state copy, focus styles; fix what it finds (full email in the phone header, wrapping long names, larger tap targets, Share dialog focus)
- The README covers the full setup in a Quick start: DB → migrations → backend → frontend → tests, plus a short demo script with two emails and one team

## Deploy

### Phase 20: Deploy v1 to Render with Terraform ✅
- `infra/` holds Terraform for Render's free tier: a PostgreSQL 17 database, the FastAPI web service and the React static site, built from `main`
- The API runs `alembic upgrade head` on start; `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` and `VITE_API_URL` are wired by Terraform, with no secret in the repo
- The README explains the one-time Render setup, `terraform apply`, checking the live app and `terraform destroy`

### Phase 20b: Test, apply and deploy from GitHub Actions
- Every pull request runs the backend and frontend tests and checks the Terraform files (`fmt`, `validate`)
- Every merge to `main` runs the same checks, then deploys that exact commit to Render through its API and waits until it is live; a failed check ships nothing
- Render's own auto-deploy is turned off; `terraform apply` stays manual, with local state

### Phase 20c: Production database on DigitalOcean
- The API uses a DigitalOcean PostgreSQL database, set with the Terraform variable `database_url` (never committed)
- The data in the Render database is copied over; the Render database stays as a fallback

## MCP

### Phase 21: MCP server
- A local MCP server (`backend/app/mcp_server.py`, stdio) with the tools `add_link`, `list_links(scope)`, `share_link` and `list_teams`, with the user's email as a parameter
- The tools reuse the existing `services/`, with no duplicated logic and no bypassing of the access rules
- Tests through an in-memory MCP client, and README instructions for connecting from an MCP client (such as Claude Code)

## Knowledge base (RAG)

### Phase 22: Status lifecycle
- Allow the statuses `pending → processing → ready | failed`
- The `StatusBadge` shows all four

### Phase 23: RAG client service
- `services/rag_client.py` wraps the external RAG API (base URL and key in config)
- Mocked in tests

### Phase 24: Send a link to RAG
- `POST /links/{id}/ingest` (owner or `edit`) sets `processing`, calls RAG, then sets `ready` or `failed`
- An "Ingest" or "Retry" button in the UI

### Phase 25: Automatic ingestion
- A new link is queued for ingestion in the background after it is created

### Phase 26: Ask the knowledge base
- `POST /ask` with `{question, scope: "mine" | "team" | "all", team_id?}` returns an answer and the source links
- Sources are limited to links the user can access within the chosen scope, using `services/access.py`
- An "Ask" page: a scope picker, a question box, the answer and the cited links
- An `ask(scope)` tool on the MCP server (Phase 21), using the same service

## Rules for every phase

- Keep each phase small. If a phase grows, split it.
- Add or update tests for the changed behavior, including access tests for anything shared.
- Update the README when how-to-run changes.
- Do not pull work forward from later phases.
