# Phase 20c: Production database on DigitalOcean — Plan

See [requirements.md](requirements.md) and [validation.md](validation.md).

## 1. Spec ✅
1.1 Roadmap, tech stack and this spec

## 2. Terraform and README ✅
2.1 `database_url` variable, used in `main.tf`; `terraform.tfvars.example`

2.2 README: the production database, switching and copying

## 3. Data ✅
3.1 Back up, then drop, the old `defaultdb` tables

3.2 The user allows their IP address on the Render database

3.3 Copy the Render data and compare row counts

## 4. Switch (the user)
4.1 `terraform apply`, then check the live app

4.2 Remove the IP address from the Render database's allow list
