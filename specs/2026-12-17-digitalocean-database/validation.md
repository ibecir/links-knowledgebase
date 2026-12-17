# Phase 20c: Production database on DigitalOcean — Validation

## A. Code
- [ ] `git diff feature/phase-20b-github-actions-deploy --stat -- backend frontend` is empty
- [ ] No password or host of the DigitalOcean database in any commit; `infra/terraform.tfvars` is ignored
- [ ] `terraform fmt -check` and `terraform validate` pass
- [ ] Backend and frontend tests pass

## B. Data
- [ ] Row counts match between Render and DigitalOcean for every Link Manager table
- [ ] `alembic current` against DigitalOcean shows the head revision
- [ ] The API runs locally against DigitalOcean and `/api/health` reports `"database":"ok"`

## C. Live (the user)
- [ ] `terraform plan` changes only the API's `DATABASE_URL` (and the Phase 20b changes, if not applied yet)
- [ ] After `apply`, `/api/health` is ok and existing links are visible
- [ ] A link added in the live app appears in the DigitalOcean database
