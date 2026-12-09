# Phase 0: Repository skeleton — Validation

The branch can merge when **every** check below passes. Run the checks from the repo root.

## A. Files exist
- [ ] `.gitignore`, `README.md` and `CLAUDE.md` exist at the root
- [ ] `specs/2026-12-09-repository-skeleton/` has `requirements.md`, `plan.md` and `validation.md`
- [ ] No Docker files (`docker-compose.yml`, `Dockerfile`) and no backend or frontend code (`backend/` and `frontend/` do not exist yet)

## B. Database is reachable
```bash
pg_isready -h localhost -p 5432
psql -h localhost -p 5432 -U becirisakovic -d linkmanager -tAc "select current_database(), current_user;"
```
- [ ] `pg_isready` reports `accepting connections`
- [ ] `psql` prints `linkmanager|becirisakovic` with no password prompt

## C. Reset works
```bash
psql -d linkmanager -c "create table t(x int); insert into t values (1);"
dropdb linkmanager && createdb linkmanager
psql -d linkmanager -c "select * from t;"   # → relation "t" does not exist
```
- [ ] After the reset in the README, the database is empty

## D. Ignore rules
```bash
touch .env backend.pyc .env.example && mkdir -p node_modules/x && touch node_modules/x/a
git status --porcelain          # must NOT list .env, *.pyc, node_modules
git check-ignore -q .env.example && echo "WRONG: .env.example ignored" || echo ok
rm -rf .env backend.pyc .env.example node_modules
```
- [ ] `.env`, `*.pyc` and `node_modules/` are ignored
- [ ] `.env.example` is **not** ignored

## E. Documentation
- [ ] Following the README's Database section word for word gives a working `linkmanager` database
- [ ] The README links to all three constitution files, and the links resolve
- [ ] The README marks the Backend and Frontend as coming in Phases 1 and 2. No command in it fails today.
- [ ] The README Workflow section and `CLAUDE.md` describe the same conventions (branch name, spec folder, one PR per phase, ✅ on merge)
- [ ] No file in the repo mentions Docker as part of the setup (`grep -rni docker --exclude-dir=.git .` only hits "no Docker" notes)
- [ ] The `DATABASE_URL` example in `specs/tech-stack.md` is `postgresql+psycopg://becirisakovic@localhost:5432/linkmanager`

## F. Merge readiness
- [ ] The commits follow `plan.md` groups and have imperative subjects
- [ ] `specs/roadmap.md` shows ✅ on Phase 0
- [ ] The PR to `main` is open, and its description links this folder
