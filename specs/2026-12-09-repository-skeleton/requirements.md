# Phase 0: Repository skeleton — Requirements

- **Roadmap phase:** Phase 0 (Foundation)
- **Branch:** `feature/phase-0-repository-skeleton`
- **Date:** 2026-12-09

## Context

The repository holds only the constitution in `specs/` (mission, tech-stack, roadmap). Before any backend or frontend code exists, the project needs a skeleton: a database that runs with one command, ignore rules, a README, and written conventions so every later phase follows the same spec-driven workflow.

## Scope

### In scope
1. **`docker-compose.yml`** at the repo root, running **PostgreSQL 16 only**
   - The host port comes from an env var: `${DB_PORT:-5433}:5432`
   - User, password and database name come from env vars with defaults (`linkmanager` / `linkmanager` / `linkmanager`)
   - A **named volume** for data
2. **Root `.env.example`** with the compose variables: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DB_PORT`
3. **`.gitignore`** covering Python, Node/Vite, env files, OS and editor files, and test or coverage output
4. **`README.md`**
   - Project intro and links to `specs/mission.md`, `specs/tech-stack.md` and `specs/roadmap.md`
   - Prerequisites (Docker, Python 3.12+, Node 20+)
   - Start, stop, reset and connect to the database
   - Backend and frontend sections marked *"coming in Phase 1/2"*
   - A **Workflow** section with the branch and commit conventions (below)
5. **`CLAUDE.md`**: short instructions for agents. Read `specs/` first, follow the per-feature folder format, keep phases small, and don't pull work forward.
6. **Roadmap tracking**: a convention to mark a merged phase with ✅ in `specs/roadmap.md`. Phase 0 is marked when this branch merges.
7. **Spec alignment**: update the sample `DATABASE_URL` in `specs/tech-stack.md` to port `5433` so it matches the compose default.

### Out of scope
- Any backend or frontend code (Phases 1 and 2)
- A Postgres healthcheck (not chosen; can be added later if a phase needs it)
- A separate test database (not chosen for Phase 0; Phase 1 decides how pytest gets its DB)
- CI and lint configuration
- Containers for the backend or frontend (only Postgres runs in Docker, per tech-stack.md)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Host port `${DB_PORT:-5433}` | A local Postgres already listens on 5432 on the dev machine. The env var lets others use 5432. |
| D2 | Named volume `pgdata` | Data survives `docker compose down`. `down -v` is the documented reset. |
| D3 | Root `.env.example` for compose only | Keeps DB container settings separate from the `backend/` and `frontend/` env files that come in Phases 1 and 2. |
| D4 | README covers only what works now | No instructions that fail. Later phases extend the README. |
| D5 | Conventions live in the README Workflow section and in `CLAUDE.md` | People and agents read the same rules. |
| D6 | No healthcheck or test DB yet | Not chosen for this phase, to keep Phase 0 minimal. |

## Conventions to document

- **Branches:** `feature/phase-<N>-<short-name>` from `main`
- **Feature specs:** `specs/YYYY-MM-DD-<feature-name>/` containing `requirements.md`, `plan.md` and `validation.md`, written before the code
- **Commits:** small and focused, imperative subject (e.g. `Add docker-compose for Postgres`)
- **Pull requests:** one PR per phase, merged only when `validation.md` passes
- **Roadmap:** on merge, add ✅ to the phase heading in `specs/roadmap.md`
