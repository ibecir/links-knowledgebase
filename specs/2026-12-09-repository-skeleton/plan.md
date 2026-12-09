# Phase 0: Repository skeleton — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Ignore rules
1.1 Create `.gitignore` with sections for:
- Python: `__pycache__/`, `*.pyc`, `.venv/`, `venv/`, `.pytest_cache/`, `.coverage`, `htmlcov/`, `*.egg-info/`
- Node/Vite: `node_modules/`, `dist/`, `coverage/`
- Env: `.env`, `.env.*`, `!.env.example`
- OS and editor: `.DS_Store`, `.idea/`, `.vscode/`

1.2 Commit: `Add .gitignore`

## 2. Database with Docker Compose
2.1 Create the root `.env.example`:
```
POSTGRES_USER=linkmanager
POSTGRES_PASSWORD=linkmanager
POSTGRES_DB=linkmanager
DB_PORT=5433
```
2.2 Create `docker-compose.yml`:
- Service `db`, image `postgres:16`, `restart: unless-stopped`
- `environment` from the variables above, each with a default (`${POSTGRES_USER:-linkmanager}` …)
- `ports: "${DB_PORT:-5433}:5432"`
- Named volume `pgdata:/var/lib/postgresql/data`

2.3 Run `docker compose up -d` and connect with `psql` to confirm it works

2.4 Commit: `Add docker-compose for PostgreSQL`

## 3. Spec alignment
3.1 In `specs/tech-stack.md`, change the backend `DATABASE_URL` example to `localhost:5433`

3.2 Commit: `Align tech-stack DB port with compose default`

## 4. README
4.1 Create `README.md` with these sections:
1. **Link Manager**: a one-paragraph description and links to the three constitution specs
2. **Prerequisites**: Docker, Python 3.12+, Node 20+
3. **Database**: copy `.env.example` → `.env` (optional), `docker compose up -d`, `docker compose ps`, connect (`psql` / `docker compose exec db psql -U linkmanager`), stop (`down`), reset (`down -v`)
4. **Backend**: *Coming in Phase 1*
5. **Frontend**: *Coming in Phase 2*
6. **Workflow**: branches, feature spec folders, commits, one PR per phase, ✅ in the roadmap on merge

4.2 Commit: `Add README with database setup and workflow`

## 5. Agent instructions
5.1 Create `CLAUDE.md`, under about 40 lines:
- Read `specs/mission.md`, `specs/tech-stack.md` and `specs/roadmap.md` before any work. The tech stack is non-negotiable.
- For a phase, create the branch and `specs/YYYY-MM-DD-<feature>/` with `requirements.md`, `plan.md` and `validation.md`. Ask the user about the spec before writing it.
- Implement only the current phase, follow `plan.md` in order, and keep commits small.
- Before calling the work done, run every check in `validation.md`.
- Local dev note: DB on port 5433 by default.

5.2 Commit: `Add CLAUDE.md agent instructions`

## 6. Validate and close
6.1 Run every check in `validation.md` from a clean state (`docker compose down -v` first)

6.2 Add ✅ to `### Phase 0: Repository skeleton` in `specs/roadmap.md`

6.3 Commit: `Mark Phase 0 done in roadmap`

6.4 Push the branch and open a PR to `main`
