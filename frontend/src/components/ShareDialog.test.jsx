import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockFetch } from '../test/utils'
import ShareDialog from './ShareDialog'

const link = { id: 7, url: 'https://example.com', title: 'Example', permission: 'owner' }
const team = { id: 3, name: 'Study group', owner_id: 1, created_at: '2026-12-10T10:00:00Z', members: [] }
const bobShare = {
  id: 11,
  link_id: 7,
  permission: 'view',
  created_at: '2026-12-10T10:00:00Z',
  user: { id: 2, email: 'bob@example.com' },
  team: null,
}
const teamShare = { ...bobShare, id: 12, permission: 'edit', user: null, team: { id: 3, name: 'Study group' } }

// GET shares and teams; `handlers` maps "METHOD /path" to a response function.
function api({ shares = [bobShare], teams = [team], handlers = {} } = {}) {
  return mockFetch((url, options) => {
    const path = new URL(url).pathname.replace(/^\/api/, '')
    const key = `${options.method ?? 'GET'} ${path}`
    if (handlers[key]) return handlers[key](options)
    if (key === 'GET /links/7/shares') return jsonResponse(200, shares)
    if (key === 'GET /teams') return jsonResponse(200, teams)
    return jsonResponse(500, { detail: `Unexpected ${key}` })
  })
}

const list = () => screen.getByRole('region', { name: 'Current shares' })

describe('ShareDialog', () => {
  it('loads and lists the current shares', async () => {
    api({ shares: [bobShare, teamShare] })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading shares…')
    expect(await screen.findByRole('combobox', { name: 'Permission for bob@example.com' })).toHaveValue('view')
    expect(screen.getByRole('combobox', { name: 'Permission for Study group' })).toHaveValue('edit')
    expect(within(list()).getByText('team')).toBeInTheDocument()
    // The name is its own element, so the tag never ends up inside cut-off text.
    expect(within(list()).getByText('Study group')).toHaveClass('break-words')
    expect(within(list()).getByText('bob@example.com')).toHaveClass('break-all')
  })

  it('focuses the email field once the shares have loaded, but not when switching back to Person', async () => {
    api()
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    // The focus effect can run just after the field appears, so wait for it.
    const email = await screen.findByLabelText('Email')
    await waitFor(() => expect(email).toHaveFocus())

    fireEvent.click(screen.getByRole('radio', { name: 'Team' }))
    screen.getByRole('radio', { name: 'Person' }).focus()
    fireEvent.click(screen.getByRole('radio', { name: 'Person' }))
    expect(screen.getByRole('radio', { name: 'Person' })).toHaveFocus()
  })

  it('says "Not shared yet." when there are no shares', async () => {
    api({ shares: [] })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    expect(await screen.findByText('Not shared yet.')).toBeInTheDocument()
  })

  it('shows a load error with Retry', async () => {
    let fail = true
    mockFetch((url) => {
      if (fail) return jsonResponse(500, { detail: 'Internal server error' })
      return jsonResponse(200, url.endsWith('/teams') ? [team] : [])
    })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the shares')
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Not shared yet.')).toBeInTheDocument()
  })

  it('shares with a person by email', async () => {
    const created = { ...bobShare, id: 13, permission: 'edit', user: { id: 4, email: 'carol@example.com' } }
    const fetchMock = api({ shares: [], handlers: { 'POST /links/7/shares': () => jsonResponse(201, created) } })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: ' Carol@Example.com ' } })
    fireEvent.change(screen.getByLabelText('Permission'), { target: { value: 'edit' } })
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(await screen.findByRole('combobox', { name: 'Permission for carol@example.com' })).toHaveValue('edit')
    const post = fetchMock.mock.calls.find(([, options]) => options.method === 'POST')
    expect(JSON.parse(post[1].body)).toEqual({ email: 'carol@example.com', permission: 'edit' })
    expect(screen.getByLabelText('Email')).toHaveValue('')
  })

  it('rejects an invalid email without sending anything', async () => {
    const fetchMock = api({ shares: [] })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'nope' } })
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email')
    expect(fetchMock.mock.calls.some(([, options]) => options.method === 'POST')).toBe(false)
  })

  it('shares with a team picked from my teams', async () => {
    const fetchMock = api({ shares: [], handlers: { 'POST /links/7/shares': () => jsonResponse(201, teamShare) } })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.click(await screen.findByRole('radio', { name: 'Team' }))
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveValue('3')
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(await screen.findByRole('combobox', { name: 'Permission for Study group' })).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, options]) => options.method === 'POST')
    expect(JSON.parse(post[1].body)).toEqual({ team_id: 3, permission: 'view' })
  })

  it('explains when I am in no team', async () => {
    api({ shares: [], teams: [] })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.click(await screen.findByRole('radio', { name: 'Team' }))

    expect(screen.getByText(/You are not in any team yet/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled()
  })

  it('shows a duplicate share error from the API', async () => {
    api({ handlers: { 'POST /links/7/shares': () => jsonResponse(409, { detail: 'Already shared with this user' }) } })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'bob@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Already shared with this user')
  })

  it('changes a permission', async () => {
    const fetchMock = api({
      handlers: { 'PATCH /links/7/shares/11': () => jsonResponse(200, { ...bobShare, permission: 'edit' }) },
    })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.change(await screen.findByRole('combobox', { name: 'Permission for bob@example.com' }), {
      target: { value: 'edit' },
    })

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Permission for bob@example.com' })).toHaveValue('edit'),
    )
    const patch = fetchMock.mock.calls.find(([, options]) => options.method === 'PATCH')
    expect(JSON.parse(patch[1].body)).toEqual({ permission: 'edit' })
  })

  it('keeps the old permission and shows the error when a change fails', async () => {
    api({ handlers: { 'PATCH /links/7/shares/11': () => jsonResponse(500, { detail: 'Internal server error' }) } })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.change(await screen.findByRole('combobox', { name: 'Permission for bob@example.com' }), {
      target: { value: 'edit' },
    })

    expect(await within(list()).findByRole('alert')).toHaveTextContent('Internal server error')
    expect(screen.getByRole('combobox', { name: 'Permission for bob@example.com' })).toHaveValue('view')
  })

  it.each([
    ['204', () => new Response(null, { status: 204 })],
    ['404', () => jsonResponse(404, { detail: 'Share not found' })],
  ])('revokes a share (%s)', async (_, respond) => {
    api({ handlers: { 'DELETE /links/7/shares/11': respond } })
    render(<ShareDialog link={link} onClose={vi.fn()} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Revoke bob@example.com' }))

    expect(await screen.findByText('Not shared yet.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('Done calls onClose', async () => {
    api()
    const onClose = vi.fn()
    render(<ShareDialog link={link} onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onClose).toHaveBeenCalled()
  })
})
