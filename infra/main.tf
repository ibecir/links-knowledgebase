locals {
  db_name  = "${var.name_prefix}-db"
  api_name = "${var.name_prefix}-api"
  app_name = "${var.name_prefix}-app"

  # Render names a service's subdomain after it when the name is free (see var.frontend_url).
  frontend_url = coalesce(var.frontend_url, "https://${local.app_name}.onrender.com")

  # DigitalOcean when var.database_url is set, else the Render database below.
  # Both hand out postgresql://… (or postgres://…); the app uses psycopg 3.
  database_url = replace(
    coalesce(var.database_url, render_postgres.db.connection_info.internal_connection_string),
    "/^postgres(ql)?:\\/\\//",
    "postgresql+psycopg://",
  )
}

# The fallback database, used when var.database_url is null.
# PostgreSQL 17 on the free plan: 1 GB, expires 30 days after creation.
resource "render_postgres" "db" {
  name          = local.db_name
  plan          = "free"
  region        = var.region
  version       = "17"
  database_name = "linkmanager"
  database_user = "linkmanager"
}

# Signs the sign-in tokens. Generated once and kept in the state.
resource "random_password" "jwt_secret" {
  length  = 48
  special = false
}

# FastAPI on the native Python runtime, built from backend/.
resource "render_web_service" "api" {
  name              = local.api_name
  plan              = "free"
  region            = var.region
  root_directory    = "backend"
  health_check_path = "/api/health"

  # Free plans have no pre-deploy command, so migrations run on every start (Alembic skips applied ones).
  start_command = "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT"

  runtime_source = {
    native_runtime = {
      repo_url      = var.repo_url
      branch        = var.branch
      auto_deploy   = false # GitHub Actions deploys each tested commit (.github/workflows/deploy.yml)
      runtime       = "python"
      build_command = "pip install -r requirements.txt"
    }
  }

  env_vars = {
    PYTHON_VERSION = { value = "3.13" }
    DATABASE_URL   = { value = local.database_url }
    JWT_SECRET     = { value = random_password.jwt_secret.result }
    CORS_ORIGINS   = { value = local.frontend_url }
  }
}

# The React app, built from frontend/ and served from Render's CDN.
resource "render_static_site" "app" {
  name           = local.app_name
  repo_url       = var.repo_url
  branch         = var.branch
  auto_deploy    = false # deployed by GitHub Actions
  root_directory = "frontend"
  build_command  = "npm ci && npm run build"
  publish_path   = "dist"

  env_vars = {
    NODE_VERSION = { value = "24" }
    # Baked into the bundle at build time.
    VITE_API_URL = { value = "${render_web_service.api.url}/api" }
  }

  # react-router: every path serves index.html, so reloading /teams works.
  routes = [
    {
      type        = "rewrite"
      source      = "/*"
      destination = "/index.html"
    },
  ]
}
