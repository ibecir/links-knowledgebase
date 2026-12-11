# Phase 20b: Test, apply and deploy from GitHub Actions — Requirements

- **Roadmap phase:** Phase 20b (between the Render deploy and the RAG phases, so 21–27 keep their numbers)
- **Branch:** `feature/phase-20b-github-actions-deploy` (from `main` after Phase 20 merged)
- **Date:** 2026-12-11

## Context

Phase 20 put v1 on Render. Since then Render rebuilds the API and the app on every push to `main` (`auto_deploy`), without running a single test, and `terraform apply` runs only by hand from one laptop that also holds the only copy of the state. This phase makes every merge to `main` go through one pipeline in GitHub Actions: **tests → `terraform apply` → deploy that commit**. If any step fails, nothing ships.

## Scope

### In scope
1. `.github/workflows/deploy.yml` with three jobs:
   - `test`: backend `pytest` against a `postgres:17` service; frontend `npm test` and `npm run build`. On pull requests and on `main`.
   - `terraform`: `fmt -check`, `init`, `validate`; `plan` on pull requests, `apply -auto-approve` on `main`. Needs `test`.
   - `deploy`: on `main` only. Triggers a deploy of `github.sha` for the API and the app through Render's API, waits until both are `live`, then checks `GET /api/health`. Needs `terraform`.
2. Terraform state in **HCP Terraform**: a `cloud {}` block in `infra/versions.tf`, workspace `link-manager-prod`.
3. `auto_deploy = false` on the API and the app, so Render no longer deploys on its own.
4. Outputs `api_service_id` and `app_service_id` for the deploy job.
5. README: a **CI/CD** section (pipeline, secrets, the one-time state migration).

### Out of scope
- Any application code change
- Preview environments per pull request, a staging environment, custom domains
- Running `terraform` from HCP's own runners (remote execution) or HCP's VCS integration
- Branch protection rules (the user sets them on GitHub if wanted)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | HCP Terraform free tier for state, **local execution mode** | Free, encrypted, locked state that CI and the laptop share. Local execution keeps Terraform running on the GitHub runner, so the Render credentials stay in GitHub secrets and nothing is duplicated in HCP. |
| D2 | The organization comes from `TF_CLOUD_ORGANIZATION` (a GitHub variable, and the shell locally), not from the `cloud {}` block | No account name hard-coded in the repo; anyone can point the config at their own organization. |
| D3 | `auto_deploy = false`; CI deploys with `POST /v1/services/{id}/deploys` and `{"commitId": github.sha}` | Code ships only after the tests and the apply pass, and exactly the commit that was tested. The provider maps `auto_deploy = false` to the trigger `off`. The Render API uses the same `RENDER_API_KEY`, so no extra deploy-hook secret is needed. |
| D4 | The deploy job polls until the deploy is `live` (fails on `build_failed`, `update_failed`, `canceled`, `deactivated` or after 20 minutes), then `curl --fail …/api/health` | A red run means the site is not updated; a green run means it is live and healthy. |
| D5 | CI's test database is a `postgres:17` service container | The tests need PostgreSQL 17 (Alembic migrations, CHECK constraints). The GitHub runner image has no PostgreSQL 17. "No Docker" is about local development and stays true there. |
| D6 | One workflow, `concurrency: deploy-${{ github.ref }}` without cancelling | Two merges never apply or deploy at the same time; a pull request run never blocks `main`. |
| D7 | Secrets `TF_API_TOKEN`, `RENDER_API_KEY`, `RENDER_OWNER_ID`; variable `TF_CLOUD_ORGANIZATION` | The minimum the three jobs need. |
| D8 | Pull requests from forks get no secrets, so their `terraform` job is skipped | Repository secrets are never exposed to fork code. |

## One-time setup (the user)
1. HCP Terraform account and organization; a user or team API token.
2. `terraform login`, `export TF_CLOUD_ORGANIZATION=<org>`, `cd infra && terraform init -migrate-state` (answer `yes`). Then set the workspace's execution mode to **Local** in HCP and delete the local `terraform.tfstate*` files once `terraform plan` works.
3. GitHub → Settings → Secrets and variables → Actions: the three secrets and the variable from D7.
