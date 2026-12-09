# Phase 0: Repository skeleton — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Ignore rules ✅
1.1 Create `.gitignore` with sections for:
- Python: `__pycache__/`, `*.py[cod]`, `.venv/`, `venv/`, `.pytest_cache/`, `.coverage`, `htmlcov/`, `*.egg-info/`
- Node/Vite: `node_modules/`, `dist/`, `coverage/`
- Env: `.env`, `.env.*`, `!.env.example`
- OS and editor: `.DS_Store`, `.idea/`, `.vscode/`

1.2 Commit: `Add .gitignore`

## 2. Local database ✅
2.1 Confirm the local server is up: `pg_isready -h localhost -p 5432`

2.2 Create the database: `createdb -h localhost -p 5432 -U becirisakovic linkmanager`

2.3 Connect to confirm it works: `psql -h localhost -U becirisakovic -d linkmanager -c "select current_database(), current_user;"`

2.4 Commit the spec update that removes Docker: `Use local PostgreSQL instead of Docker`

## 3. README ✅
3.1 Create `README.md` with these sections:
1. **Link Manager**: a one-paragraph description and links to the three constitution specs
2. **Prerequisites**: PostgreSQL running locally on 5432, Python 3.12+, Node 20+
3. **Database**: create (`createdb linkmanager`), connect (`psql -d linkmanager`), reset (`dropdb linkmanager && createdb linkmanager`), and the connection URL
4. **Backend**: *Coming in Phase 1*
5. **Frontend**: *Coming in Phase 2*
6. **Workflow**: branches, feature spec folders, commits, one PR per phase, ✅ in the roadmap on merge

3.2 Commit: `Add README with database setup and workflow`

## 4. Agent instructions ✅
4.1 Create `CLAUDE.md`, under about 40 lines:
- Read `specs/mission.md`, `specs/tech-stack.md` and `specs/roadmap.md` before any work. The tech stack is non-negotiable.
- For a phase, create the branch and `specs/YYYY-MM-DD-<feature>/` with `requirements.md`, `plan.md` and `validation.md`. Ask the user about the spec before writing it.
- Implement only the current phase, follow `plan.md` in order, and keep commits small.
- Before calling the work done, run every check in `validation.md`.
- Local dev note: no Docker; PostgreSQL runs locally on `localhost:5432`, database `linkmanager`, user `becirisakovic`.

4.2 Commit: `Add CLAUDE.md agent instructions`

## 5. Validate and close ✅
5.1 Run every check in `validation.md`

5.2 Add ✅ to `### Phase 0: Repository skeleton` in `specs/roadmap.md`

5.3 Commit: `Mark Phase 0 done in roadmap`

5.4 Push the branch and open a PR to `main`
