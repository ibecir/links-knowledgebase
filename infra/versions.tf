terraform {
  required_version = ">= 1.6"

  # State lives in HCP Terraform, shared by CI and the laptop. The workspace runs in
  # Local execution mode: Terraform runs here (or on the GitHub runner); HCP only stores and locks the state.
  # The organization comes from TF_CLOUD_ORGANIZATION, so no account name is in the repo.
  cloud {
    workspaces {
      name = "link-manager-prod"
    }
  }

  required_providers {
    render = {
      source  = "render-oss/render"
      version = "~> 1.9"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

# Credentials come from the environment (the shell, or repository secrets in CI), never from a file in the repo:
#   export RENDER_API_KEY=rnd_...      (Account settings → API keys)
#   export RENDER_OWNER_ID=tea-...     (your workspace id, or usr-... for a personal account)
provider "render" {}
