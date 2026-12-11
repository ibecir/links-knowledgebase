# Phase 20b: Test and deploy from GitHub Actions — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] No application change: `git diff main --stat -- backend frontend` is empty
- [ ] No secret committed: no API key, token or password in `git diff main`; `git status` shows no `*.tfstate`, `*.tfvars` or `.terraform/`
- [ ] No `cloud {}` or `backend` block in `infra/`; the state stays local

## B. Terraform (no account needed)
```bash
cd infra
terraform fmt -check
terraform init -backend=false && terraform validate
```
- [ ] Both pass

## C. Workflow
- [ ] `deploy.yml` parses as YAML; `deploy` needs `test` and `terraform-check` and runs only on `push`
- [ ] `bash -n .github/scripts/render-deploy.sh` passes, and the script fails with a clear message when the service id or `RENDER_API_KEY` is missing

## D. Existing tests
```bash
cd backend && pytest -q
cd ../frontend && npm test && npm run build
```
- [ ] All pass

## E. Live (the user, after the one-time setup in requirements.md)
- [ ] The local `terraform plan` shows only `auto_deploy` true → false on the API and the app plus the two new outputs; `apply` makes those changes
- [ ] On the pull request: `test` and `terraform-check` are green; `deploy` is skipped
- [ ] After the merge: `deploy` deploys the API, then the app, waits for `live`, and the health check passes
- [ ] The Render dashboard shows deploys of the merged commit triggered by the API, and no auto-deploy
- [ ] A pull request with a failing test is red, and nothing deploys

## F. Hand-over
- [ ] Commits follow the `plan.md` groups with imperative subjects
- [ ] Nothing was pushed. ✅ goes on Phase 20b after the merge.
