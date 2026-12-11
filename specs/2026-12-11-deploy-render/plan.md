# Phase 20: Deploy v1 to Render with Terraform — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 `tech-stack.md`: Deployment row and section; `roadmap.md`: Phase 20 Deploy, RAG and MCP renumbered to 21–27 (and the two code comments that named Phase 20)

1.2 Write `requirements.md`, `plan.md` and `validation.md`

1.3 Commits: `Add Phase 20 deploy to the roadmap and tech stack`, `Add Phase 20 deploy spec`

## 2. Terraform ✅
2.1 `infra/versions.tf`, `variables.tf`, `main.tf`, `outputs.tf`, `terraform.tfvars.example`

2.2 `.gitignore` for Terraform files; commit `.terraform.lock.hcl`

2.3 `terraform fmt -check` and `terraform validate`

2.4 Commit: `Add Terraform config for Render`

## 3. README ✅
3.1 **Deploy to Render** section

3.2 Commit: `Document deploying to Render`
