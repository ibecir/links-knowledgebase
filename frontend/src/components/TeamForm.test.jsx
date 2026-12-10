import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockFetch, signInAs } from '../test/utils'
import TeamForm, { teamNameError } from './TeamForm'

const team = { id: 3, name: 'Study group', owner_id: 1, created_at: '2026-12-10T10:00:00Z', members: [] }

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('teamNameError', () => {
  it.each([
    ['', 'Enter a team name'],
    ['   ', 'Enter a team name'],
    ['a'.repeat(101), 'Team name is too long (max 100 characters)'],
  ])('%j → %j', (name, message) => {
    expect(teamNameError(name)).toBe(message)
  })

  it.each(['a', ` ${'a'.repeat(100)} `, 'Study group'])('%j is fine', (name) => {
    expect(teamNameError(name)).toBeNull()
  })
})

describe('TeamForm', () => {
  it('rejects a blank name without sending anything', () => {
    const fetchMock = mockFetch(() => jsonResponse(201, team))
    render(<TeamForm onSaved={vi.fn()} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Team name'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create team' }))

    expect(screen.getByText('Enter a team name')).toBeInTheDocument()
    expect(screen.getByLabelText('Team name')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('creates a team with the trimmed name, showing Saving… meanwhile', async () => {
    const pending = deferred()
    const fetchMock = mockFetch(() => pending.promise)
    const onSaved = vi.fn()
    const onSavingChange = vi.fn()
    signInAs()
    render(<TeamForm onSaved={onSaved} onCancel={vi.fn()} onSavingChange={onSavingChange} />)

    fireEvent.change(screen.getByLabelText('Team name'), { target: { value: '  Study group ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create team' }))

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(onSavingChange).toHaveBeenLastCalledWith(true)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams')
    expect(JSON.parse(options.body)).toEqual({ name: 'Study group' })

    pending.resolve(jsonResponse(201, team))
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(team))
    expect(onSavingChange).toHaveBeenLastCalledWith(false)
  })

  it('shows the API error, such as a duplicate name', async () => {
    mockFetch(() => jsonResponse(409, { detail: 'You already have a team with this name' }))
    const onSaved = vi.fn()
    render(<TeamForm onSaved={onSaved} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Team name'), { target: { value: 'study GROUP' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create team' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('You already have a team with this name')
    expect(screen.getByRole('button', { name: 'Create team' })).toBeEnabled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('renames: pre-filled, Save changes, PATCH to the team', async () => {
    const renamed = { ...team, name: 'Readers' }
    const fetchMock = mockFetch(() => jsonResponse(200, renamed))
    const onSaved = vi.fn()
    render(<TeamForm team={team} onSaved={onSaved} onCancel={vi.fn()} />)

    expect(screen.getByLabelText('Team name')).toHaveValue('Study group')
    fireEvent.change(screen.getByLabelText('Team name'), { target: { value: 'Readers' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(renamed))
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/teams/3')
    expect(options.method).toBe('PATCH')
  })

  it('renaming without a change sends nothing', () => {
    const fetchMock = mockFetch(() => jsonResponse(200, team))
    const onSaved = vi.fn()
    render(<TeamForm team={team} onSaved={onSaved} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Team name'), { target: { value: ' Study group ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSaved).toHaveBeenCalledWith(team)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('Cancel calls onCancel', () => {
    const onCancel = vi.fn()
    render(<TeamForm onSaved={vi.fn()} onCancel={onCancel} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
