# Phase 4: Link model — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`).

## A. Structure
- [ ] `app/models/link.py` exists and `Link` is exported from `app/models/__init__.py`
- [ ] Exactly two migrations in `alembic/versions/`; the new one revises the users migration
- [ ] No link router, schema or service yet: `ls app/routers app/schemas app/services | grep -i link` finds nothing
- [ ] `frontend/` is unchanged: `git diff main --stat -- ../frontend` is empty
- [ ] No `create_all` in `app/`: `grep -rn "create_all" app` finds nothing

## B. Migrations
```bash
alembic downgrade base && alembic upgrade head
alembic downgrade -1 && alembic upgrade head
psql -d linkmanager -c '\d links'
alembic check
```
- [ ] Every downgrade and upgrade succeeds
- [ ] `links` has `id`, `url` (`varchar(2048)`, not null), `title` (`varchar(500)`, nullable), `status` (`varchar(20)`, not null, default `'pending'`), `owner_id` (not null), `created_at` and `updated_at` (`timestamp with time zone`, default `now()`)
- [ ] `\d links` shows the index `ix_links_owner_id`, the check `ck_links_status` and the foreign key to `users(id)` with `ON DELETE CASCADE`
- [ ] `alembic check` reports no new upgrade operations

## C. Database rules (by hand)
```bash
psql -d linkmanager -c "insert into links (url, owner_id) values ('https://x.dev', -1)"            # FK error
psql -d linkmanager -c "insert into links (url, status, owner_id) select 'https://x.dev', 'ready', min(id) from users"   # check error
```
- [ ] Both inserts fail with the expected error and leave no rows

## D. Tests
```bash
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # note
pytest -q
psql -d linkmanager -tAc "select (select count(*) from users), (select count(*) from links)"   # same
```
- [ ] All tests pass, including the Phase 1 and Phase 3 tests
- [ ] The counts are the same before and after the run

## E. Specs
- [ ] `tech-stack.md` records the `links` column types, `ck_links_status` and the cascade from users

## F. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
