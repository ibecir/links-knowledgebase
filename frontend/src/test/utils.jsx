import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import App from '../App'
import { useUserStore } from '../context/userStore'

export const ANA = { id: 1, email: 'ana@example.com', created_at: '2026-12-10T10:00:00Z' }

export function jsonResponse(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Stub fetch with a handler (url, options) => Response | Promise<Response>, and return the mock.
export function mockFetch(handler) {
  const fetchMock = vi.fn(async (url, options) => handler(String(url), options ?? {}))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function signInAs(user = ANA, token = 'tok') {
  useUserStore.getState().signIn(token, user)
}

export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
