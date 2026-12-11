output "app_url" {
  description = "Open this in a browser. If it differs from the API's CORS origin below, set frontend_url to it and apply again."
  value       = render_static_site.app.url
}

output "api_url" {
  description = "The API; check it with: curl <api_url>/api/health"
  value       = render_web_service.api.url
}

output "cors_origin" {
  description = "The origin the API accepts (CORS_ORIGINS)."
  value       = local.frontend_url
}

output "api_service_id" {
  description = "Render service id of the API (srv-…), for the GitHub variable RENDER_API_SERVICE_ID."
  value       = render_web_service.api.id
}

output "app_service_id" {
  description = "Render service id of the static site (srv-…), for the GitHub variable RENDER_APP_SERVICE_ID."
  value       = render_static_site.app.id
}
