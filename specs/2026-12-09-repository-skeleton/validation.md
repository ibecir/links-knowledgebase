# Phase 0: Repository skeleton — Validation

The branch can merge when **every** check below passes. Run the checks from the repo root, starting from a clean state.

## A. Files exist
- [ ] `.gitignore`, `.env.example`, `docker-compose.yml`, `README.md` and `CLAUDE.md` exist at the root
- [ ] `specs/2026-12-09-repository-skeleton/` has `requirements.md`, `plan.md` and `validation.md`
- [ ] No backend or frontend code was added (`backend/` and `frontend/` do not exist yet)

## B. Database runs
```bash
docker compose down -v        # clean start
docker compose config -q      # compose file is valid → no output, exit 0
docker compose up -d
docker compose ps             # db service is "running"
docker compose exec db psql -U linkmanager -d linkmanager -c "select version();"
```
- [ ] `config -q` exits 0
- [ ] `psql` prints `PostgreSQL 16.x`
- [ ] The host port is **5433** by default: `docker compose port db 5432` → `0.0.0.0:5433`
- [ ] The override works: `DB_PORT=5434 docker compose up -d` then `docker compose port db 5432` → `…:5434` (switch back afterwards)

## C. Data persists and resets
```bash
docker compose exec db psql -U linkmanager -d linkmanager -c "create table t(x int); insert into t values (1);"
docker compose down && docker compose up -d
docker compose exec db psql -U linkmanager -d linkmanager -c "select * from t;"   # → 1 row
docker compose down -v && docker compose up -d
docker compose exec db psql -U linkmanager -d linkmanager -c "select * from t;"   # → relation does not exist
```
- [ ] The row survives `down`/`up`
- [ ] The table is gone after `down -v`

## D. Ignore rules
```bash
touch .env backend.pyc && mkdir -p node_modules/x && touch node_modules/x/a
git status --porcelain          # must NOT list .env, *.pyc, node_modules
git check-ignore -q .env.example && echo "WRONG: .env.example ignored" || echo ok
rm -rf .env backend.pyc node_modules
```
- [ ] `.env`, `*.pyc` and `node_modules/` are ignored
- [ ] `.env.example` is **not** ignored

## E. Documentation
- [ ] Following the README's Database section word for word on a clean checkout starts the DB with no extra steps
- [ ] The README links to all three constitution files, and the links resolve
- [ ] The README marks the Backend and Frontend as coming in Phases 1 and 2. No command in it fails today.
- [ ] The README Workflow section and `CLAUDE.md` describe the same conventions (branch name, spec folder, one PR per phase, ✅ on merge)
- [ ] The `DATABASE_URL` example in `specs/tech-stack.md` uses port 5433

## F. Merge readiness
- [ ] The commits follow `plan.md` groups and have imperative subjects
- [ ] `specs/roadmap.md` shows ✅ on Phase 0
- [ ] The PR to `main` is open, and its description links this folder
