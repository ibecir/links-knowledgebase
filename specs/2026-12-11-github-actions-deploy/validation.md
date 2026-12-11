# Phase 20b: Test, apply and deploy from GitHub Actions — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] No application change: `git diff main --stat -- backend frontend` is empty
- [ ] No secret committed: no API key, token or password in `git diff main`; `git status` shows no `*.tfstate`, `*.tfvars` or `.terraform/`
- [ ] No organization name or account id hard-coded in `infra/` or the workflow

## B. Terraform (no account needed)
```bash
cd infra
terraform fmt -check
terraform init -backend=false && terraform validate
```
- [ ] Both pass

## C. Workflow
```bash
actionlint .github/workflows/deploy.yml
```
- [ ] No findings

## D. Existing tests
```bash
cd backend && pytest -q
cd ../frontend && npm test && npm run build
```
- [ ] All pass

## E. Live (the user, after the one-time setup in requirements.md)
- [ ] `terraform init -migrate-state` moved the state to HCP; `terraform plan` locally shows only `auto_deploy` true → false on the API and the app
- [ ] On the pull request: `test` and `terraform` are green, and the plan in the `terraform` job log shows `0 to add, 2 to change, 0 to destroy`
- [ ] After the merge: the run applies, deploys both services, waits for `live`, and the health check passes
- [ ] The Render dashboard shows the new deploys triggered by the API for the merged commit, and no extra auto-deploy
- [ ] A pull request with a failing test stops at `test`: `terraform` and `deploy` do not run

## F. Hand-over
- [ ] Commits follow the `plan.md` groups with imperative subjects
- [ ] Nothing was pushed. ✅ goes on Phase 20b after the merge.
