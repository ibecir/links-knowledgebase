// The only module that talks to the backend. Every API call goes through request().

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...options.headers },
    })
  } catch {
    throw new ApiError('Cannot reach the API. Is the backend running?', 0)
  }

  const body = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    const message = typeof body?.detail === 'string' ? body.detail : `Request failed (${response.status})`
    throw new ApiError(message, response.status)
  }
  return body
}

export function getHealth() {
  return request('/health')
}
