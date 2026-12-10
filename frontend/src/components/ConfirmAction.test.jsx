import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../services/api'
import ConfirmAction from './ConfirmAction'

function renderConfirm(action, extra = {}) {
  const props = { onDone: vi.fn(), onCancel: vi.fn(), onBusyChange: vi.fn(), ...extra }
  render(
    <ConfirmAction confirmLabel="Delete" busyLabel="Deleting…" action={action} {...props}>
      <p>Study group</p>
    </ConfirmAction>,
  )
  return props
}

describe('ConfirmAction', () => {
  it('shows the message; Cancel calls onCancel without running the action', () => {
    const action = vi.fn()
    const { onCancel } = renderConfirm(action)

    expect(screen.getByText('Study group')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
    expect(action).not.toHaveBeenCalled()
  })

  it('runs the action, shows the busy label and calls onDone', async () => {
    let resolve
    const action = vi.fn(() => new Promise((r) => (resolve = r)))
    const { onDone, onBusyChange } = renderConfirm(action)

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(onBusyChange).toHaveBeenLastCalledWith(true)

    resolve(null)
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(onBusyChange).toHaveBeenLastCalledWith(false)
  })

  it('treats a 404 as done', async () => {
    const { onDone } = renderConfirm(() => Promise.reject(new ApiError('Team not found', 404)))

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows any other error and stays open', async () => {
    const { onDone } = renderConfirm(() => Promise.reject(new ApiError('Only the team owner can do this', 403)))

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Only the team owner can do this')
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled()
    expect(onDone).not.toHaveBeenCalled()
  })
})
