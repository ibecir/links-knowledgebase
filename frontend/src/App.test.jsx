import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { useUserStore } from './context/userStore'
import { ANA, jsonResponse, mockFetch, renderApp, signInAs } from './test/utils'

const healthy = (url) => (url.endsWith('/health') ? jsonResponse(200, { status: 'ok', database: 'ok' }) : jsonResponse(200, []))

describe('App routes', () => {
  it('sends a signed-out user from / to the sign-in page', async () => {
    mockFetch(healthy)
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Link Manager' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sign in with your email' })).toBeInTheDocument()
    expect(await screen.findByText('API connected')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Switch user' })).not.toBeInTheDocument()
  })

  it('sends a signed-in user from /signin to My links, with the email and Switch user in the header', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/signin')

    expect(await screen.findByRole('heading', { name: 'My links' })).toBeInTheDocument()
    expect(screen.getByText(ANA.email)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch user' })).toBeInTheDocument()
  })

  it('sends unknown paths to /', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/nowhere')

    expect(await screen.findByRole('heading', { name: 'My links' })).toBeInTheDocument()
  })

  it('Switch user signs out and shows the sign-in page', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Switch user' }))

    expect(await screen.findByRole('heading', { name: 'Sign in with your email' })).toBeInTheDocument()
    expect(useUserStore.getState()).toMatchObject({ token: null, user: null })
    expect(screen.queryByText(ANA.email)).not.toBeInTheDocument()
  })
})

describe('API status on the sign-in page', () => {
  it('shows "API unreachable" with the message and a Retry button when the API is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    renderApp('/signin')

    expect(await screen.findByText('API unreachable')).toBeInTheDocument()
    expect(screen.getByText('Cannot reach the API. Is the backend running?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('calls the API again on Retry and shows "API connected"', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(200, { status: 'ok', database: 'ok' }))
    vi.stubGlobal('fetch', fetchMock)
    renderApp('/signin')

    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('API connected')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })
})

describe('Header navigation', () => {
  it('links My links and Teams, and marks the current page', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(await screen.findByRole('heading', { name: 'My links' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'My links' })).toHaveAttribute('aria-current', 'page')

    fireEvent.click(within(nav).getByRole('link', { name: 'Teams' }))

    expect(await screen.findByRole('heading', { name: 'Teams' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Teams' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'My links' })).not.toHaveAttribute('aria-current')
  })

  it('links Shared with me', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Main' })
    fireEvent.click(within(nav).getByRole('link', { name: 'Shared with me' }))

    expect(await screen.findByRole('heading', { name: 'Shared with me' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Shared with me' })).toHaveAttribute('aria-current', 'page')
  })

  it('hides the navigation and protects /teams when signed out', async () => {
    mockFetch(healthy)
    renderApp('/teams')

    expect(await screen.findByRole('heading', { name: 'Sign in with your email' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })
})

describe('StrictMode', () => {
  it.each([
    ['/', '/links?scope=mine'],
    ['/shared', '/links?scope=shared'],
    ['/teams', '/teams'],
  ])('loads %s with one request', async (path, expected) => {
    const fetchMock = mockFetch(() => jsonResponse(200, []))
    signInAs()
    render(
      <StrictMode>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </StrictMode>,
    )

    await screen.findByText(/yet/)
    const urls = fetchMock.mock.calls.map(([url]) => url)
    expect(urls).toHaveLength(1)
    expect(urls[0]).toContain(expected)
  })
})

describe('Header', () => {
  it('shows the signed-in email once, labelled "Signed in as" for phones', async () => {
    mockFetch(healthy)
    signInAs()
    renderApp('/')

    await screen.findByRole('heading', { name: 'My links' })
    expect(screen.getAllByText(ANA.email)).toHaveLength(1)
    expect(screen.getByText(ANA.email).parentElement).toHaveTextContent(`Signed in as ${ANA.email}`)
  })
})
