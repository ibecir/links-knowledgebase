terraform {
  required_version = ">= 1.6"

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

# Credentials come from the shell, never from a file in the repo:
#   export RENDER_API_KEY=rnd_...      (Account settings → API keys)
#   export RENDER_OWNER_ID=tea-...     (your workspace id, or usr-... for a personal account)
provider "render" {}
