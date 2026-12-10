// The only module that talks to the backend. Every API call goes through request().
import { useUserStore } from '../context/userStore'

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Turn an error body into one readable sentence. A 422 carries the field errors in `errors`.
function errorMessage(body, status) {
  const firstError = Array.isArray(body?.errors) ? body.errors[0]?.msg : null
  if (typeof firstError === 'string') return firstError.replace(/^Value error, /, '')
  if (typeof body?.detail === 'string') return body.detail
  return `Request failed (${status})`
}

// GETs in flight, keyed by token and path. An identical GET made while one is pending shares it,
// so React's StrictMode (which mounts every component twice in development) sends one request.
const pendingGets = new Map()

function request(path, options = {}) {
  if (options.method && options.method !== 'GET') return send(path, options)
  const key = `${useUserStore.getState().token ?? ''} ${path}`
  if (!pendingGets.has(key)) {
    pendingGets.set(key, send(path, options).finally(() => pendingGets.delete(key)))
  }
  return pendingGets.get(key)
}

async function send(path, { json, headers, ...options } = {}) {
  const token = useUserStore.getState().token
  const allHeaders = { Accept: 'application/json', ...headers }
  if (token) allHeaders.Authorization = `Bearer ${token}`
  if (json !== undefined) allHeaders['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: allHeaders,
      body: json !== undefined ? JSON.stringify(json) : options.body,
    })
  } catch {
    throw new ApiError('Cannot reach the API. Is the backend running?', 0)
  }

  const body = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    // The token expired or its user is gone: sign out so the app shows the sign-in page.
    if (response.status === 401 && token && useUserStore.getState().token === token) {
      useUserStore.getState().signOut()
    }
    throw new ApiError(errorMessage(body, response.status), response.status)
  }
  return body
}

export function getHealth() {
  return request('/health')
}

// Returns { access_token, token_type, user }.
export function signIn(email) {
  return request('/session', { method: 'POST', json: { email } })
}

// scope: "mine" (default), "shared" (other people's links shared with me) or "team" (needs teamId).
// Every link carries owner_email and my permission ("owner" | "edit" | "view").
export function listLinks({ scope = 'mine', teamId, limit, offset }) {
  const query = new URLSearchParams({ scope })
  if (teamId !== undefined) query.set('team_id', String(teamId))
  query.set('limit', String(limit))
  query.set('offset', String(offset))
  return request(`/links?${query}`)
}

// Returns the created link (status "pending").
export function createLink({ url, title }) {
  return request('/links', { method: 'POST', json: { url, title } })
}

// Partial update; returns the updated link.
export function updateLink(id, changes) {
  return request(`/links/${id}`, { method: 'PATCH', json: changes })
}

// Resolves to null (204 No Content).
export function deleteLink(id) {
  return request(`/links/${id}`, { method: 'DELETE' })
}

// The teams the current user belongs to, newest first, each with its members ({id, email}).
export function listTeams() {
  return request('/teams')
}

// Returns the created team; the caller is its owner and first member.
export function createTeam(name) {
  return request('/teams', { method: 'POST', json: { name } })
}

// Owner only; returns the updated team.
export function renameTeam(id, name) {
  return request(`/teams/${id}`, { method: 'PATCH', json: { name } })
}

// Owner only; resolves to null (204 No Content).
export function deleteTeam(id) {
  return request(`/teams/${id}`, { method: 'DELETE' })
}

// Owner only; returns the new member {id, email}. The user is created if they never signed in.
export function addTeamMember(teamId, email) {
  return request(`/teams/${teamId}/members`, { method: 'POST', json: { email } })
}

// The owner removes someone else, or a member removes themselves (leave). Resolves to null.
export function removeTeamMember(teamId, userId) {
  return request(`/teams/${teamId}/members/${userId}`, { method: 'DELETE' })
}

// Owner only. Each share is {id, link_id, permission, created_at, user: {id, email} | null, team: {id, name} | null}.
export function listShares(linkId) {
  return request(`/links/${linkId}/shares`)
}

// target is { email } or { teamId }; permission is "view" or "edit". Returns the new share.
export function createShare(linkId, { email, teamId, permission }) {
  const json = email !== undefined ? { email, permission } : { team_id: teamId, permission }
  return request(`/links/${linkId}/shares`, { method: 'POST', json })
}

// Returns the updated share.
export function updateShare(linkId, shareId, permission) {
  return request(`/links/${linkId}/shares/${shareId}`, { method: 'PATCH', json: { permission } })
}

// Resolves to null (204 No Content).
export function deleteShare(linkId, shareId) {
  return request(`/links/${linkId}/shares/${shareId}`, { method: 'DELETE' })
}
