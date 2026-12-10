import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ANA, jsonResponse, mockFetch, renderApp, signInAs } from '../test/utils'

function makeLink(id, extra = {}) {
  return {
    id,
    url: `https://site${id}.example`,
    title: `Link ${id}`,
    status: 'pending',
    owner_id: 2,
    owner_email: 'bob@example.com',
    permission: 'view',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
    ...extra,
  }
}

const team = {
  id: 3,
  name: 'Study group',
  owner_id: 2,
  created_at: '2026-12-10T10:00:00Z',
  members: [{ id: ANA.id, email: ANA.email }, { id: 2, email: 'bob@example.com' }],
}

// handlers maps "METHOD /path?scope" (scope only for GET /links) to a response function.
function api(handlers) {
  return mockFetch((url, options) => {
    const parsed = new URL(url)
    const path = parsed.pathname.replace(/^\/api/, '')
    const method = options.method ?? 'GET'
    const scope = path === '/links' ? `?${parsed.searchParams.get('scope')}` : ''
    const handler = handlers[`${method} ${path}${scope}`]
    return handler ? handler(options, parsed) : jsonResponse(500, { detail: `Unexpected ${method} ${path}${scope}` })
  })
}

describe('Shared with me', () => {
  it('lists links shared with me, with the owner and permission, and only the allowed actions', async () => {
    api({
      'GET /links?shared': () =>
        jsonResponse(200, [makeLink(1, { permission: 'edit' }), makeLink(2, { owner_email: 'carol@example.com' })]),
    })
    signInAs()
    renderApp('/shared')

    expect(await screen.findByRole('heading', { name: 'Shared with me' })).toBeInTheDocument()
    const [editable, viewOnly] = await screen.findAllByRole('article')
    expect(within(editable).getByText('Shared by bob@example.com')).toBeInTheDocument()
    expect(within(editable).getByText('edit')).toBeInTheDocument()
    expect(within(editable).getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit'])
    expect(within(viewOnly).getByText('Shared by carol@example.com')).toBeInTheDocument()
    expect(within(viewOnly).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add link' })).not.toBeInTheDocument()
  })

  it('shows its own empty state without Add', async () => {
    api({ 'GET /links?shared': () => jsonResponse(200, []) })
    signInAs()
    renderApp('/shared')

    expect(await screen.findByText('Nothing shared with you yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add/ })).not.toBeInTheDocument()
  })

  it('shows its own error', async () => {
    api({ 'GET /links?shared': () => jsonResponse(500, { detail: 'Internal server error' }) })
    signInAs()
    renderApp('/shared')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load shared links')
  })

  it('edits a link shared with edit permission, in place', async () => {
    api({
      'GET /links?shared': () => jsonResponse(200, [makeLink(1, { permission: 'edit' })]),
      'PATCH /links/1': (options) => jsonResponse(200, makeLink(1, { permission: 'edit', ...JSON.parse(options.body) })),
    })
    signInAs()
    renderApp('/shared')

    fireEvent.click(await screen.findByRole('button', { name: 'Edit Link 1' }))
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText(/Title/), { target: { value: 'Fixed' } })
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('link', { name: 'Fixed' })).toBeInTheDocument()
  })
})

describe('Team links', () => {
  it('shows the links shared with the team, my own included', async () => {
    const fetchMock = api({
      'GET /teams': () => jsonResponse(200, [team]),
      'GET /links?team': () =>
        jsonResponse(200, [makeLink(5, { owner_id: ANA.id, owner_email: ANA.email, permission: 'owner' }), makeLink(6)]),
    })
    signInAs()
    renderApp('/teams/3')

    expect(await screen.findByRole('heading', { name: 'Study group · links' })).toBeInTheDocument()
    const [mine, theirs] = await screen.findAllByRole('article')
    expect(within(mine).getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit', 'Share', 'Delete'])
    expect(within(theirs).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← Teams' })).toHaveAttribute('href', '/teams')
    const linksCall = fetchMock.mock.calls.find(([url]) => url.includes('/links?'))
    expect(new URL(linksCall[0]).searchParams.get('team_id')).toBe('3')
  })

  it('shows the team empty state', async () => {
    api({ 'GET /teams': () => jsonResponse(200, [team]), 'GET /links?team': () => jsonResponse(200, []) })
    signInAs()
    renderApp('/teams/3')

    expect(await screen.findByText('No links shared with this team yet.')).toBeInTheDocument()
  })

  it('says "Team not found." for a team I am not in', async () => {
    api({ 'GET /teams': () => jsonResponse(200, [team]) })
    signInAs()
    renderApp('/teams/99')

    expect(await screen.findByText('Team not found.')).toBeInTheDocument()
  })

  it('is reached from Links on a team card', async () => {
    api({ 'GET /teams': () => jsonResponse(200, [team]), 'GET /links?team': () => jsonResponse(200, []) })
    signInAs()
    renderApp('/teams')

    fireEvent.click(await screen.findByRole('link', { name: 'Links of Study group' }))

    expect(await screen.findByRole('heading', { name: 'Study group · links' })).toBeInTheDocument()
  })
})

describe('Sharing from My links', () => {
  it('opens the Share dialog for an owned link', async () => {
    api({
      'GET /links?mine': () => jsonResponse(200, [makeLink(8, { owner_id: ANA.id, owner_email: ANA.email, permission: 'owner' })]),
      'GET /links/8/shares': () => jsonResponse(200, []),
      'GET /teams': () => jsonResponse(200, [team]),
    })
    signInAs()
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Share Link 8' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Share link' })).toBeInTheDocument()
    expect(await within(dialog).findByText('Not shared yet.')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
