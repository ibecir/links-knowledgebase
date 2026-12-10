import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockFetch } from '../test/utils'
import { emailError } from './AddMemberForm'
import TeamCard from './TeamCard'

const ANA = { id: 1, email: 'ana@example.com' }
const BOB = { id: 2, email: 'bob@example.com' }
const team = { id: 3, name: 'Study group', owner_id: 1, created_at: '2026-12-10T10:00:00Z', members: [ANA, BOB] }

function renderCard(currentUserId) {
  const handlers = {
    onRename: vi.fn(),
    onDelete: vi.fn(),
    onLeave: vi.fn(),
    onRemoveMember: vi.fn(),
    onMemberAdded: vi.fn(),
  }
  render(
    <MemoryRouter>
      <TeamCard team={team} currentUserId={currentUserId} {...handlers} />
    </MemoryRouter>,
  )
  return handlers
}

describe('emailError', () => {
  it.each([
    ['', 'Enter an email'],
    ['not-an-email', 'Enter a valid email'],
    ['a b@example.com', 'Enter a valid email'],
    ['ana@example', 'Enter a valid email'],
    [`${'a'.repeat(310)}@example.com`, 'Enter a valid email'],
  ])('%j → %j', (email, message) => {
    expect(emailError(email)).toBe(message)
  })

  it('accepts a simple address', () => {
    expect(emailError('bob@example.com')).toBeNull()
  })
})

describe('TeamCard for the owner', () => {
  it('shows the name, the Owner badge and the labelled members', () => {
    renderCard(ANA.id)

    expect(screen.getByRole('heading', { name: 'Study group' })).toBeInTheDocument()
    expect(screen.getByText('Owner')).toBeInTheDocument()
    expect(screen.getByText('2 members')).toBeInTheDocument()
    const members = within(screen.getByRole('list', { name: 'Members of Study group' })).getAllByRole('listitem')
    expect(members[0]).toHaveTextContent('ana@example.comowner · you')
    expect(members[1]).toHaveTextContent('bob@example.com')
  })

  it('has Rename, Delete, Remove (not on themselves) and Add member, but no Leave', () => {
    const handlers = renderCard(ANA.id)

    fireEvent.click(screen.getByRole('button', { name: 'Rename Study group' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete Study group' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove bob@example.com' }))

    expect(handlers.onRename).toHaveBeenCalledWith(team)
    expect(handlers.onDelete).toHaveBeenCalledWith(team)
    expect(handlers.onRemoveMember).toHaveBeenCalledWith(team, BOB)
    expect(screen.queryByRole('button', { name: 'Remove ana@example.com' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Add member')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Leave/ })).not.toBeInTheDocument()
  })

  it('adds a member with the trimmed, lowercased email and clears the input', async () => {
    const carol = { id: 4, email: 'carol@example.com' }
    const fetchMock = mockFetch(() => jsonResponse(201, carol))
    const { onMemberAdded } = renderCard(ANA.id)

    fireEvent.change(screen.getByLabelText('Add member'), { target: { value: '  Carol@Example.com ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add member to Study group' }))

    expect(screen.getByRole('button', { name: 'Add member to Study group' })).toHaveTextContent('Adding…')
    await vi.waitFor(() => expect(onMemberAdded).toHaveBeenCalledWith(team, carol))
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3/members')
    expect(JSON.parse(options.body)).toEqual({ email: 'carol@example.com' })
    expect(screen.getByLabelText('Add member')).toHaveValue('')
  })

  it('rejects an invalid email without sending anything', () => {
    const fetchMock = mockFetch(() => jsonResponse(201, {}))
    renderCard(ANA.id)

    fireEvent.change(screen.getByLabelText('Add member'), { target: { value: 'not-an-email' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add member to Study group' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows "Already a member" from the API and keeps the email', async () => {
    mockFetch(() => jsonResponse(409, { detail: 'Already a member' }))
    const { onMemberAdded } = renderCard(ANA.id)

    fireEvent.change(screen.getByLabelText('Add member'), { target: { value: 'bob@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add member to Study group' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Already a member')
    expect(screen.getByLabelText('Add member')).toHaveValue('bob@example.com')
    expect(onMemberAdded).not.toHaveBeenCalled()
  })
})

describe('TeamCard for a member', () => {
  it('shows Leave and no owner controls', () => {
    const handlers = renderCard(BOB.id)

    expect(screen.queryByText('Owner')).not.toBeInTheDocument()
    const members = within(screen.getByRole('list', { name: 'Members of Study group' })).getAllByRole('listitem')
    expect(members[0]).toHaveTextContent('ana@example.comowner')
    expect(members[1]).toHaveTextContent('bob@example.comyou')
    expect(screen.queryByRole('button', { name: /^(Rename|Delete|Remove)/ })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Add member')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Leave Study group' }))
    expect(handlers.onLeave).toHaveBeenCalledWith(team)
  })
})

describe('TeamCard links', () => {
  it.each([[ANA.id], [BOB.id]])('links to the team links page (user %s)', (userId) => {
    renderCard(userId)

    expect(screen.getByRole('link', { name: 'Links of Study group' })).toHaveAttribute('href', '/teams/3')
  })
})
