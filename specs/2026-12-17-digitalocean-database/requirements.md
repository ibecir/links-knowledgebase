# Phase 20c: Production database on DigitalOcean — Requirements

- **Roadmap phase:** Phase 20c
- **Branch:** `feature/phase-20c-digitalocean-database` (from the Phase 20b branch, which is not merged yet and changes the same files; merge 20b first)
- **Date:** 2026-12-17

## Context
The live database is a free Render Postgres, which expires 30 days after creation. The user has a DigitalOcean PostgreSQL 18 cluster and wants the live data there.

## Scope
### In scope
1. Terraform variable `database_url`; when it is null the API uses the Render database
2. Replace the old tables in the DigitalOcean `defaultdb` and copy the Render data in
3. README, tech stack and roadmap

### Out of scope
- Application code, local development and CI's test database
- Managing the DigitalOcean cluster with Terraform
- Syncing the two databases

## Decisions
| # | Decision | Reason |
|---|----------|--------|
| D1 | Use `defaultdb` and replace the old app's tables there | The user's choice. Its `users` and `links` clash with ours. They are backed up first. |
| D2 | Copy the Render data with `pg_dump` / `pg_restore` | Nothing is lost. `alembic_version` comes along, so the API's `alembic upgrade head` has nothing to do. |
| D3 | Keep the Render database in Terraform | The user's choice: an easy way back. It still expires 30 days after creation. |
| D4 | The connection string lives in the gitignored `terraform.tfvars`, not in a shell variable | A forgotten `export` would silently switch the API back to Render. |
