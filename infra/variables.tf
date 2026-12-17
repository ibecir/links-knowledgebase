variable "name_prefix" {
  description = "Prefix for every Render resource name. The app and API names become their onrender.com subdomains, so pick something unique."
  type        = string
  default     = "link-manager"
}

variable "region" {
  description = "Render region for all three resources (frankfurt, ohio, oregon, singapore or virginia)."
  type        = string
  default     = "frankfurt"
}

variable "repo_url" {
  description = "GitHub repository Render builds from. Render must have access to it (connect GitHub in the dashboard first)."
  type        = string
  default     = "https://github.com/ibecir/links-knowledgebase"
}

variable "branch" {
  description = "Branch Render builds and auto-deploys from."
  type        = string
  default     = "main"
}

variable "frontend_url" {
  description = "Public URL of the static site, used for the API's CORS_ORIGINS. Leave null to use https://<name_prefix>-app.onrender.com; set it to the app_url output if Render added a suffix to the name."
  type        = string
  default     = null
}

variable "database_url" {
  description = "Connection string of the external (DigitalOcean) database: postgresql://user:password@host:port/db?sslmode=require. Leave null to use the Render database."
  type        = string
  default     = null
  sensitive   = true
}
