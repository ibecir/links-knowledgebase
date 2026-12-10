import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ANA, jsonResponse, mockFetch, renderApp, signInAs } from '../test/utils'

const BOB = { id: 2, email: 'bob@example.com' }
const CAROL = { id: 4, email: 'carol@example.com' }

const owned = {
  id: 3,
  name: 'Study group',
  owner_id: ANA.id,
  created_at: '2026-12-10T10:00:00Z',
  members: [{ id: ANA.id, email: ANA.email }, BOB],
}
const joined = {
  id: 7,
  name: 'Book club',
  owner_id: BOB.id,
  created_at: '2026-12-09T10:00:00Z',
  members: [{ id: ANA.id, email: ANA.email }, BOB],
}

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

// A fake API: GET /teams returns `teams`; `handlers` maps "METHOD /path" to a response function.
function api(teams = [owned, joined], handlers = {}) {
  return mockFetch((url, options) => {
    const path = new URL(url).pathname.replace(/^\/api/, '')
    const key = `${options.method ?? 'GET'} ${path}`
    if (handlers[key]) return handlers[key](options)
    if (key === 'GET /teams') return jsonResponse(200, teams)
    return jsonResponse(500, { detail: `Unexpected ${key}` })
  })
}

const card = (name) => screen.getByRole('article', { name })
const dialog = () => screen.getByRole('dialog')

async function openTeams(teams, handlers) {
  const fetchMock = api(teams, handlers)
  signInAs()
  renderApp('/teams')
  await screen.findByRole('heading', { name: 'Teams' })
  return fetchMock
}

describe('Teams page', () => {
  it('shows a loading state, then the teams, newest first', async () => {
    const pending = deferred()
    mockFetch(() => pending.promise)
    signInAs()
    renderApp('/teams')

    expect(screen.getByRole('status')).toHaveTextContent('Loading your teams…')

    pending.resolve(jsonResponse(200, [owned, joined]))
    const cards = await screen.findAllByRole('article')
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual(['Study group', 'Book club'])
    expect(within(card('Study group')).getByText('Owner')).toBeInTheDocument()
    expect(within(card('Book club')).queryByText('Owner')).not.toBeInTheDocument()
  })

  it('shows the empty state', async () => {
    await openTeams([])

    expect(await screen.findByText('No teams yet.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create your first team' })).toBeInTheDocument()
  })

  it('shows an error with Retry, and Retry loads the teams', async () => {
    let fail = true
    mockFetch(() => (fail ? jsonResponse(500, { detail: 'Internal server error' }) : jsonResponse(200, [owned])))
    signInAs()
    renderApp('/teams')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load your teams')
    expect(alert).toHaveTextContent('Internal server error')

    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('article', { name: 'Study group' })).toBeInTheDocument()
  })

  it('creates a team, which appears at the top', async () => {
    const created = {
      id: 9,
      name: 'Readers',
      owner_id: ANA.id,
      created_at: '2026-12-10T12:00:00Z',
      members: [{ id: ANA.id, email: ANA.email }],
    }
    await openTeams([owned], { 'POST /teams': () => jsonResponse(201, created) })
    await screen.findByRole('article', { name: 'Study group' })

    fireEvent.click(screen.getByRole('button', { name: 'New team' }))
    expect(within(dialog()).getByRole('heading', { name: 'New team' })).toBeInTheDocument()
    fireEvent.change(within(dialog()).getByLabelText('Team name'), { target: { value: 'Readers' } })
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Create team' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getAllByRole('article')[0]).toHaveAccessibleName('Readers')
  })

  it('shows a duplicate name error in the New team modal', async () => {
    await openTeams([owned], {
      'POST /teams': () => jsonResponse(409, { detail: 'You already have a team with this name' }),
    })
    await screen.findByRole('article', { name: 'Study group' })

    fireEvent.click(screen.getByRole('button', { name: 'New team' }))
    fireEvent.change(within(dialog()).getByLabelText('Team name'), { target: { value: 'study GROUP' } })
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Create team' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('You already have a team with this name')
  })

  it('renames a team in place', async () => {
    await openTeams([owned], {
      'PATCH /teams/3': (options) => jsonResponse(200, { ...owned, name: JSON.parse(options.body).name }),
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Rename Study group' }))
    expect(within(dialog()).getByLabelText('Team name')).toHaveValue('Study group')
    fireEvent.change(within(dialog()).getByLabelText('Team name'), { target: { value: 'Readers' } })
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('article', { name: 'Readers' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deletes a team after confirmation; Cancel keeps it', async () => {
    const pending = deferred()
    await openTeams([owned], { 'DELETE /teams/3': () => pending.promise })

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Study group' }))
    expect(within(dialog()).getByRole('heading', { name: 'Delete this team?' })).toBeInTheDocument()
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(card('Study group')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete Study group' }))
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Delete' }))
    expect(within(dialog()).getByRole('button', { name: 'Deleting…' })).toBeDisabled()

    pending.resolve(new Response(null, { status: 204 }))
    expect(await screen.findByText('No teams yet.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('a 404 on delete removes the team without an error', async () => {
    await openTeams([owned], { 'DELETE /teams/3': () => jsonResponse(404, { detail: 'Team not found' }) })

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Study group' }))
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('No teams yet.')).toBeInTheDocument()
  })

  it('shows other errors in the delete modal', async () => {
    await openTeams([owned], {
      'DELETE /teams/3': () => jsonResponse(403, { detail: 'Only the team owner can do this' }),
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Study group' }))
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Delete' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('Only the team owner can do this')
    expect(card('Study group')).toBeInTheDocument()
  })

  it('adds a member, who appears in email order', async () => {
    await openTeams([{ ...owned, members: [{ id: ANA.id, email: ANA.email }, CAROL] }], {
      'POST /teams/3/members': () => jsonResponse(201, BOB),
    })

    const studyGroup = await screen.findByRole('article', { name: 'Study group' })
    fireEvent.change(within(studyGroup).getByLabelText('Add member'), { target: { value: 'Bob@Example.com' } })
    fireEvent.click(within(studyGroup).getByRole('button', { name: 'Add member to Study group' }))

    await within(studyGroup).findByText('3 members')
    const emails = within(within(studyGroup).getByRole('list')).getAllByRole('listitem').map((li) => li.textContent)
    expect(emails[1]).toBe('bob@example.comRemove')
    expect(emails[2]).toBe('carol@example.comRemove')
  })

  it('removes a member after confirmation', async () => {
    const fetchMock = await openTeams([owned], { 'DELETE /teams/3/members/2': () => new Response(null, { status: 204 }) })

    fireEvent.click(await screen.findByRole('button', { name: 'Remove bob@example.com' }))
    expect(within(dialog()).getByRole('heading', { name: 'Remove this member?' })).toBeInTheDocument()
    expect(within(dialog()).getByText('bob@example.com')).toBeInTheDocument()
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Remove' }))

    await within(card('Study group')).findByText('1 member')
    expect(screen.queryByText('bob@example.com')).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.at(-1)[0]).toBe('http://api.test/api/teams/3/members/2')
  })

  it('a member leaves a team after confirmation', async () => {
    const fetchMock = await openTeams([owned, joined], {
      'DELETE /teams/7/members/1': () => new Response(null, { status: 204 }),
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Leave Book club' }))
    expect(within(dialog()).getByRole('heading', { name: 'Leave this team?' })).toBeInTheDocument()
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Leave' }))

    await waitFor(() => expect(screen.queryByRole('article', { name: 'Book club' })).not.toBeInTheDocument())
    expect(card('Study group')).toBeInTheDocument()
    expect(fetchMock.mock.calls.at(-1)[1].method).toBe('DELETE')
  })
})
