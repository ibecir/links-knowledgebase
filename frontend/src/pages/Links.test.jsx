import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PAGE_SIZE } from '../hooks/useLinks'
import { jsonResponse, mockFetch, renderApp, signInAs } from '../test/utils'

function makeLinks(count, start = 0) {
  return Array.from({ length: count }, (_, i) => ({
    id: 1000 - start - i,
    url: `https://site${start + i}.example`,
    title: `Link ${start + i}`,
    status: 'pending',
    owner_id: 1,
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
  }))
}

function offsetOf(url) {
  return Number(new URL(url).searchParams.get('offset'))
}

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('My links page', () => {
  it('shows a loading state, then the links', async () => {
    const pending = deferred()
    mockFetch(() => pending.promise)
    signInAs()
    renderApp('/')

    expect(screen.getByRole('status')).toHaveTextContent('Loading your links…')

    pending.resolve(jsonResponse(200, makeLinks(2)))
    expect(await screen.findByRole('link', { name: 'Link 0' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Link 1' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('asks for the first page of my links with the token', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, []))
    signInAs(undefined, 'tok-ana')
    renderApp('/')

    await screen.findByText('No links yet.')
    const [url, options] = fetchMock.mock.calls.at(-1)
    expect(url).toBe(`http://api.test/api/links?scope=mine&limit=${PAGE_SIZE}&offset=0`)
    expect(options.headers.Authorization).toBe('Bearer tok-ana')
  })

  it('shows the empty state and no Load more button', async () => {
    mockFetch(() => jsonResponse(200, []))
    signInAs()
    renderApp('/')

    expect(await screen.findByText('No links yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('shows an error with Retry, and Retry loads the links', async () => {
    let fail = true
    mockFetch(() => (fail ? jsonResponse(500, { detail: 'Internal server error' }) : jsonResponse(200, makeLinks(1))))
    signInAs()
    renderApp('/')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load your links')
    expect(alert).toHaveTextContent('Internal server error')

    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('link', { name: 'Link 0' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('loads more pages until a page comes back short', async () => {
    const total = PAGE_SIZE + 5
    const fetchMock = mockFetch((url) => {
      const offset = offsetOf(url)
      return jsonResponse(200, makeLinks(Math.min(PAGE_SIZE, total - offset), offset))
    })
    signInAs()
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'Link 0' })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(PAGE_SIZE)

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('link', { name: `Link ${total - 1}` })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(total)
    expect(offsetOf(fetchMock.mock.calls.at(-1)[0])).toBe(PAGE_SIZE)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('shows a loading state on Load more, and an error with Try again that keeps the list', async () => {
    const more = deferred()
    let calls = 0
    mockFetch((url) => {
      calls += 1
      if (offsetOf(url) === 0) return jsonResponse(200, makeLinks(PAGE_SIZE))
      return calls === 2 ? more.promise : jsonResponse(200, makeLinks(3, PAGE_SIZE))
    })
    signInAs()
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }))
    expect(screen.getByRole('button', { name: 'Loading…' })).toBeDisabled()

    more.resolve(jsonResponse(503, { detail: 'Service unavailable' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load more links: Service unavailable')
    expect(screen.getAllByRole('article')).toHaveLength(PAGE_SIZE)

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(PAGE_SIZE + 3))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('goes back to the sign-in page when the token is rejected', async () => {
    mockFetch((url) =>
      url.includes('/links')
        ? jsonResponse(401, { detail: 'Invalid or expired token' })
        : jsonResponse(200, { status: 'ok', database: 'ok' }),
    )
    signInAs()
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Sign in with your email' })).toBeInTheDocument()
  })
})

describe('Adding a link from My links', () => {
  const created = {
    id: 5000,
    url: 'https://example.com/docs',
    title: 'Docs',
    status: 'pending',
    owner_id: 1,
    created_at: '2026-12-10T11:00:00Z',
    updated_at: '2026-12-10T11:00:00Z',
  }

  function api({ existing = makeLinks(2), onCreate = () => jsonResponse(201, created) } = {}) {
    return mockFetch((url, options) => (options.method === 'POST' ? onCreate(url, options) : jsonResponse(200, existing)))
  }

  const dialog = () => screen.getByRole('dialog', { name: 'Add a link' })

  async function openModal() {
    signInAs()
    renderApp('/')
    await screen.findByRole('link', { name: 'Link 0' })
    fireEvent.click(screen.getByRole('button', { name: 'Add link' }))
    return dialog()
  }

  it('opens the form in a modal', async () => {
    api()
    const modal = await openModal()

    expect(modal).toHaveAttribute('open')
    expect(within(modal).getByLabelText('URL')).toHaveValue('')
  })

  it('saves the link, closes the modal and shows it first as pending', async () => {
    const fetchMock = api()
    const modal = await openModal()

    fireEvent.change(within(modal).getByLabelText('URL'), { target: { value: 'example.com/docs' } })
    fireEvent.change(within(modal).getByLabelText(/Title/), { target: { value: 'Docs' } })
    fireEvent.click(within(modal).getByRole('button', { name: 'Add link' }))

    await waitFor(() => expect(document.querySelector('dialog')).not.toHaveAttribute('open'))
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(3)
    expect(within(cards[0]).getByRole('link', { name: 'Docs' })).toHaveAttribute('href', 'https://example.com/docs')
    expect(within(cards[0]).getByText('pending')).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([, o]) => o.method === 'POST')).toHaveLength(1)
  })

  it('starts with an empty form the next time it opens', async () => {
    api()
    const modal = await openModal()
    fireEvent.change(within(modal).getByLabelText('URL'), { target: { value: 'half typed' } })
    fireEvent.click(within(modal).getByRole('button', { name: 'Cancel' }))

    fireEvent.click(screen.getByRole('button', { name: 'Add link' }))

    expect(within(dialog()).getByLabelText('URL')).toHaveValue('')
  })

  it('closes without saving on Cancel, Escape and a backdrop click', async () => {
    const fetchMock = api()
    await openModal()

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    expect(document.querySelector('dialog')).not.toHaveAttribute('open')

    fireEvent.click(screen.getByRole('button', { name: 'Add link' }))
    document.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(document.querySelector('dialog')).not.toHaveAttribute('open'))

    fireEvent.click(screen.getByRole('button', { name: 'Add link' }))
    fireEvent.click(document.querySelector('dialog'))
    await waitFor(() => expect(document.querySelector('dialog')).not.toHaveAttribute('open'))

    expect(fetchMock.mock.calls.some(([, o]) => o.method === 'POST')).toBe(false)
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('stays open while saving, even on Escape', async () => {
    let finish
    api({ onCreate: () => new Promise((resolve) => (finish = resolve)) })
    const modal = await openModal()

    fireEvent.change(within(modal).getByLabelText('URL'), { target: { value: 'https://example.com/docs' } })
    fireEvent.click(within(modal).getByRole('button', { name: 'Add link' }))
    await within(modal).findByRole('button', { name: 'Saving…' })

    modal.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(modal).toHaveAttribute('open')

    finish(jsonResponse(201, created))
    await waitFor(() => expect(modal).not.toHaveAttribute('open'))
  })

  it('keeps the modal open with the API error', async () => {
    api({ onCreate: () => jsonResponse(422, { detail: 'Validation error', errors: [{ msg: 'Value error, Invalid URL' }] }) })
    const modal = await openModal()

    fireEvent.change(within(modal).getByLabelText('URL'), { target: { value: 'https://example.com' } })
    fireEvent.click(within(modal).getByRole('button', { name: 'Add link' }))

    expect(await within(modal).findByRole('alert')).toHaveTextContent('Invalid URL')
    expect(modal).toHaveAttribute('open')
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('offers Add your first link in the empty state', async () => {
    api({ existing: [] })
    signInAs()
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Add your first link' }))
    fireEvent.change(within(dialog()).getByLabelText('URL'), { target: { value: 'example.com/docs' } })
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Add link' }))

    expect(await screen.findByRole('link', { name: 'Docs' })).toBeInTheDocument()
    expect(screen.queryByText('No links yet.')).not.toBeInTheDocument()
  })
})
