import { describe, expect, it, vi } from 'vitest'
import { ApiError, getHealth } from './api'

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('api', () => {
  it('returns the JSON body on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok', database: 'ok' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getHealth()).resolves.toEqual({ status: 'ok', database: 'ok' })
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/health', expect.any(Object))
  })

  it('throws an ApiError with the detail and status on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(404, { detail: 'Not Found' })))

    const error = await getHealth().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Not Found')
    expect(error.status).toBe(404)
  })

  it('falls back to a generic message when the error body has no detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(503, { status: 'error', database: 'unavailable' })))

    const error = await getHealth().catch((e) => e)
    expect(error.message).toBe('Request failed (503)')
    expect(error.status).toBe(503)
  })

  it('throws a readable ApiError when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await getHealth().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Cannot reach the API. Is the backend running?')
    expect(error.status).toBe(0)
  })
})
