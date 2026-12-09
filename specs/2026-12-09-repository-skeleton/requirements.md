# Phase 0: Repository skeleton — Requirements

- **Roadmap phase:** Phase 0 (Foundation)
- **Branch:** `feature/phase-0-repository-skeleton`
- **Date:** 2026-12-09

## Context

The repository holds only the constitution in `specs/` (mission, tech-stack, roadmap). Before any backend or frontend code exists, the project needs a skeleton: a ready database, ignore rules, a README, and written conventions so every later phase follows the same spec-driven workflow.

PostgreSQL is already installed and running locally (Homebrew, PostgreSQL 17 on `localhost:5432`). The project uses it directly. **There is no Docker.**

## Scope

### In scope
1. **`.gitignore`** covering Python, Node/Vite, env files, OS and editor files, and test or coverage output
2. **Local database** `linkmanager` on the local PostgreSQL server
   - Host `localhost`, port `5432`, user `becirisakovic`, no password
   - Connection URL: `postgresql+psycopg://becirisakovic@localhost:5432/linkmanager`
3. **`README.md`**
   - Project intro and links to `specs/mission.md`, `specs/tech-stack.md` and `specs/roadmap.md`
   - Prerequisites (PostgreSQL running locally, Python 3.12+, Node 20+)
   - Create, connect to and reset the database with `createdb`, `psql` and `dropdb`
   - Backend and frontend sections marked *"coming in Phase 1/2"*
   - A **Workflow** section with the branch and commit conventions (below)
4. **`CLAUDE.md`**: short instructions for agents. Read `specs/` first, follow the per-feature folder format, keep phases small, and don't pull work forward.
5. **Roadmap tracking**: a convention to mark a merged phase with ✅ in `specs/roadmap.md`. Phase 0 is marked when this branch merges.

### Out of scope
- Docker or Docker Compose (removed by decision D1)
- Any backend or frontend code (Phases 1 and 2)
- A separate test database (Phase 1 decides how pytest gets its DB)
- CI and lint configuration
- Root `.env` / `.env.example` (no settings need it until the backend exists in Phase 1)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | No Docker. Use the local PostgreSQL on `localhost:5432` | The developer already runs PostgreSQL locally. Docker adds setup with no benefit here. |
| D2 | Database `linkmanager`, user `becirisakovic`, no password | Matches the local server's trusted local login. Others can swap the user in their own `backend/.env`. |
| D3 | No root `.env.example` | It only existed for Docker Compose settings. Backend settings arrive with `backend/.env.example` in Phase 1. |
| D4 | README covers only what works now | No instructions that fail. Later phases extend the README. |
| D5 | Conventions live in the README Workflow section and in `CLAUDE.md` | People and agents read the same rules. |

## Conventions to document

- **Branches:** `feature/phase-<N>-<short-name>` from `main`
- **Feature specs:** `specs/YYYY-MM-DD-<feature-name>/` containing `requirements.md`, `plan.md` and `validation.md`, written before the code
- **Commits:** small and focused, imperative subject (e.g. `Add README with database setup`)
- **Pull requests:** one PR per phase, merged only when `validation.md` passes
- **Roadmap:** on merge, add ✅ to the phase heading in `specs/roadmap.md`
