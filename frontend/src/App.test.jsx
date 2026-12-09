import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

const ok = () => new Response(JSON.stringify({ status: 'ok', database: 'ok' }), { status: 200 })

describe('App', () => {
  it('shows the header, then "API connected" when the API is up', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok()))
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Link Manager' })).toBeInTheDocument()
    expect(screen.getByText('Checking API…')).toBeInTheDocument()
    expect(await screen.findByText('API connected')).toBeInTheDocument()
  })

  it('shows "API unreachable" with the message and a Retry button when the API is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    render(<App />)

    expect(await screen.findByText('API unreachable')).toBeInTheDocument()
    expect(screen.getByText('Cannot reach the API. Is the backend running?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('calls the API again on Retry and shows "API connected"', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(ok())
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('API connected')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })
})
