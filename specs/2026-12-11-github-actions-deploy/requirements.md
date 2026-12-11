# Phase 20b: Test and deploy from GitHub Actions — Requirements

- **Roadmap phase:** Phase 20b (between the Render deploy and the RAG phases, so 21–27 keep their numbers)
- **Branch:** `feature/phase-20b-github-actions-deploy` (from `main` after Phase 20 merged)
- **Date:** 2026-12-11

## Context

Phase 20 put v1 on Render. Since then Render rebuilds the API and the app on every push to `main` (`auto_deploy`), without running a single test. This phase makes every merge to `main` go through GitHub Actions first: **tests → deploy that commit**. If a check fails, nothing ships.

The first draft also ran `terraform apply` in CI, with the state in HCP Terraform. HCP Terraform is unavailable (suspended in December 2026), so that part was dropped: Terraform stays a manual step on the laptop, with local state, as in Phase 20.

## Scope

### In scope
1. `.github/workflows/deploy.yml` with three jobs:
   - `test`: backend `pytest` against a `postgres:17` service; frontend `npm test` and `npm run build`. On pull requests and on `main`.
   - `terraform-check`: `fmt -check`, `init -backend=false`, `validate`. No state and no credentials. On pull requests and on `main`.
   - `deploy`: on `main` only, after both. Triggers a deploy of `github.sha` for the API and then the app through Render's API, waits until each is `live`, then checks `GET /api/health`.
2. `.github/scripts/render-deploy.sh`: triggers one deploy and waits for it.
3. `auto_deploy = false` on the API and the app, so Render no longer deploys on its own (applied once by hand).
4. Outputs `api_service_id` and `app_service_id`, for the GitHub variables.
5. README: a **CI/CD** section (pipeline, secret, variables, one-time setup).

### Out of scope
- Any application code change
- Running `terraform plan` or `apply` in CI, and remote Terraform state
- Preview environments per pull request, a staging environment, custom domains
- Branch protection rules (the user sets them on GitHub if wanted)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | No Terraform runs in CI; the state stays local and gitignored | HCP Terraform is unavailable, and other remote state (S3, R2) means a new cloud account just to store one file. Infrastructure changes are rare and done by hand; code changes are frequent and go through CI. |
| D2 | `auto_deploy = false`; CI deploys with `POST /v1/services/{id}/deploys` and `{"commitId": github.sha}` | Code ships only after the checks pass, and exactly the commit that was tested. The provider maps `auto_deploy = false` to the trigger `off`. |
| D3 | Service ids and URLs as GitHub **variables** (`RENDER_API_SERVICE_ID`, `RENDER_APP_SERVICE_ID`, `API_URL`, `APP_URL`), copied once from `terraform output` | CI cannot read the local state. They are not secret; only `RENDER_API_KEY` is. |
| D4 | The deploy script polls until the deploy is `live` (fails on `*_failed`, `canceled`, `deactivated` or after 20 minutes), then `curl --fail …/api/health` | A red run means the site is not updated; a green run means it is live and healthy. |
| D5 | The API deploys before the app | If the API deploy fails, the old app stays live next to the old API. |
| D6 | CI's test database is a `postgres:17` service container | The tests need PostgreSQL 17 (Alembic migrations, CHECK constraints). "No Docker" is about local development and stays true there. |
| D7 | `terraform-check` in CI without a backend | Catches formatting and config errors in `infra/` on every PR at no cost. |
| D8 | `concurrency: deploy-${{ github.ref }}` without cancelling | Two merges never deploy at the same time; a pull request run never blocks `main`. |

## One-time setup (the user)
1. `cd infra && terraform apply` locally: turns off `auto_deploy` on both services and adds the two id outputs.
2. GitHub → Settings → Secrets and variables → Actions: secret `RENDER_API_KEY`; variables from D3 (values from `terraform output`).
