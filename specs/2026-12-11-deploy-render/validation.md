# Phase 20: Deploy v1 to Render with Terraform — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] No application change: `git diff feature/phase-19-v1-polish --stat -- backend frontend` shows only the two comment renumberings
- [ ] No new app dependency: `requirements.txt` and `package.json` unchanged
- [ ] No secret committed: no API key, password or JWT secret in `git diff`; `git status` shows no `*.tfstate`, `*.tfvars` or `.terraform/`

## B. Terraform (no Render account needed)
```bash
cd infra
terraform fmt -check
terraform init -backend=false && terraform validate
```
- [ ] Both pass

## C. Existing tests
```bash
cd backend && pytest -q
cd ../frontend && npm test && npm run build
```
- [ ] All pass

## D. Live deploy (the user, with a Render account)
- [ ] `terraform apply` creates the database, the API and the app
- [ ] `curl <api_url>/api/health` returns `{"status": "ok", "database": "ok"}`
- [ ] The app at `app_url` signs in, adds a link, and the browser console shows no CORS error
- [ ] Reloading a deep route such as `/teams` shows the page, not a 404
- [ ] A second `terraform plan` shows no changes

## E. Hand-over
- [ ] Commits follow the `plan.md` groups with imperative subjects
- [ ] Nothing was pushed. ✅ goes on Phase 20 after the merge.
