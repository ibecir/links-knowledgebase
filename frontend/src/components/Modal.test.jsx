import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Modal from './Modal'

function dialog() {
  return document.querySelector('dialog')
}

describe('Modal', () => {
  it('is closed and renders no content while open is false', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Add a link">
        <p>Body</p>
      </Modal>,
    )

    expect(dialog()).not.toHaveAttribute('open')
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('opens with showModal and is labelled by its title', () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
    render(
      <Modal open onClose={() => {}} title="Add a link">
        <p>Body</p>
      </Modal>,
    )

    expect(showModal).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('dialog', { name: 'Add a link' })).toHaveAttribute('open')
    expect(screen.getByText('Body')).toBeInTheDocument()
    showModal.mockRestore()
  })

  it('closes when open becomes false', () => {
    const { rerender } = render(
      <Modal open onClose={() => {}} title="Add a link">
        <p>Body</p>
      </Modal>,
    )

    rerender(
      <Modal open={false} onClose={() => {}} title="Add a link">
        <p>Body</p>
      </Modal>,
    )

    expect(dialog()).not.toHaveAttribute('open')
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('asks the parent to close on Escape (cancel) and on a backdrop click, not on a click inside', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Add a link">
        <p>Body</p>
      </Modal>,
    )

    const cancel = new Event('cancel', { cancelable: true })
    dialog().dispatchEvent(cancel)
    expect(cancel.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByText('Body'))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(dialog())
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
