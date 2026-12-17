# Phase 20b: Test and deploy from GitHub Actions — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 `roadmap.md`: ✅ on Phases 19 and 20, add Phase 20b; `tech-stack.md`: CI/CD row and section, releases from CI

1.2 Write `requirements.md`, `plan.md` and `validation.md`

1.3 Commits: `Add Phase 20b to the roadmap and tech stack`, `Add Phase 20b GitHub Actions deploy spec`

## 2. Terraform ✅
2.1 `versions.tf`: `cloud {}` block, workspace `link-manager-prod` (organization from `TF_CLOUD_ORGANIZATION`)

2.2 `main.tf`: `auto_deploy = false` on the API and the app

2.3 `outputs.tf`: `api_service_id`, `app_service_id`

2.4 `terraform fmt -check` and `terraform init -backend=false && terraform validate`

2.5 Commit: `Move Terraform state to HCP and turn off Render auto-deploy`

## 3. Workflow ✅
3.1 `.github/workflows/deploy.yml`: jobs `test`, `terraform`, `deploy`; `.github/scripts/render-deploy.sh` triggers one deploy and waits for `live`

3.2 Check the workflow (YAML parse, `bash -n`; `actionlint` was not available)

3.3 Commit: `Add GitHub Actions pipeline: test, apply, deploy`

## 4. README ✅
4.1 Update **Deploy to Render** and add **CI/CD** (pipeline, secrets, state migration)

4.2 Commit: `Document the GitHub Actions deploy`

## 5. Drop HCP Terraform ✅
HCP Terraform is unavailable (suspended in December 2026), so Terraform leaves CI and the state stays local (requirements D1). This replaces 2.1 and the `terraform` job from 3.1.

5.1 `versions.tf`: remove the `cloud {}` block

5.2 Workflow: replace the `terraform` job with `terraform-check` (`fmt`, `validate`, no state); `deploy` reads the service ids and URLs from GitHub variables; the script fails clearly when they or `RENDER_API_KEY` are missing

5.3 Specs and README: no HCP, one secret and four variables

5.4 Commit: `Drop HCP Terraform and deploy from CI without Terraform state`
