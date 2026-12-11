# Phase 20: Deploy v1 to Render with Terraform — Requirements

- **Roadmap phase:** Phase 20 (new; the RAG and MCP phases moved to 21–27)
- **Branch:** `feature/phase-20-deploy` (stacked on `feature/phase-19-v1-polish`, which is not merged yet)
- **Date:** 2026-12-11

## Context

v1 (Phases 0–19) runs only on a laptop. This phase puts it online on Render's free tier, with the infrastructure written as code in Terraform instead of being clicked together in the dashboard. Anyone with a Render account can recreate the whole deployment with `terraform apply` and remove it with `terraform destroy`.

## Scope

### In scope
1. `infra/` with Terraform for three Render resources on free plans, in one region:
   - `render_postgres` **PostgreSQL 17**, database `linkmanager`
   - `render_web_service` **API**: native Python runtime from `backend/`, runs migrations and then `uvicorn`
   - `render_static_site` **app**: `npm ci && npm run build` from `frontend/`, publishes `dist/`, rewrites `/*` to `/index.html`
2. Settings wired by Terraform: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, `PYTHON_VERSION` on the API; `VITE_API_URL` on the app.
3. Outputs: the API and app URLs.
4. `.gitignore` for Terraform state, plans, `.terraform/` and `*.tfvars`.
5. README: a **Deploy to Render** section (one-time setup, apply, check, update, destroy, free-tier limits).

### Out of scope
- Any application code change (the existing settings are enough)
- Remote Terraform state, workspaces/environments, custom domains, paid plans
- A CI job that runs `terraform` (GitHub Actions)
- Docker in any form

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Provider `render-oss/render` `~> 1.9` and `hashicorp/random` `~> 3.6`; Terraform `>= 1.6` | Render's official provider. The lock file is committed so everyone gets the same versions. |
| D2 | Credentials only from `RENDER_API_KEY` / `RENDER_OWNER_ID` in the shell | No secret in the repo or in `*.tfvars`. |
| D3 | `alembic upgrade head && uvicorn …` as the start command | Free web services have no pre-deploy command; Alembic is idempotent, so running it on every start is safe. |
| D4 | `DATABASE_URL` = the internal connection string with its scheme rewritten to `postgresql+psycopg://` in Terraform | The app uses psycopg 3; Render hands out `postgresql://`. No app change, and traffic stays on Render's private network. |
| D5 | `JWT_SECRET` from `random_password` | Generated once and kept in state, so tokens survive redeploys. |
| D6 | `VITE_API_URL` comes from the API's `url`; `CORS_ORIGINS` from the variable `frontend_url`, defaulting to `https://<app_name>.onrender.com` | The two URLs depend on each other. Render uses the service name as the subdomain when it is free; if it adds a suffix, set `frontend_url` to the `app_url` output and apply again. |
| D7 | Local, gitignored state | Enough for one owner and a course project; the state holds the DB password and the JWT secret. |
| D8 | `auto_deploy` from `main` | Terraform owns the infrastructure; every merge to `main` redeploys the code. |
| D9 | Region `frankfurt` by default | Closest to the users; a variable, so it can change. |

## Free-tier limits (accepted)
- The API sleeps after 15 minutes without traffic and takes about a minute to wake up.
- The free database has 1 GB, no backups, and **expires 30 days after creation** (14 days' grace, then deleted). One free database per workspace.
