import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LinkCard from './LinkCard'

const base = {
  id: 1,
  url: 'https://docs.example.com/guide?x=1',
  title: 'The guide',
  status: 'pending',
  owner_id: 1,
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '2026-12-10T10:00:00Z',
}

describe('LinkCard', () => {
  it('shows the title as a link that opens in a new tab', () => {
    render(<LinkCard link={base} />)

    const anchor = screen.getByRole('link', { name: 'The guide' })
    expect(anchor).toHaveAttribute('href', base.url)
    expect(anchor).toHaveAttribute('target', '_blank')
    expect(anchor).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('shows the host, the created date and the status', () => {
    render(<LinkCard link={base} />)

    expect(screen.getByText('docs.example.com')).toBeInTheDocument()
    expect(document.querySelector('time')).toHaveAttribute('datetime', base.created_at)
    expect(document.querySelector('time').textContent).toMatch(/2026/)
    expect(screen.getByText('pending')).toBeInTheDocument()
  })

  it('falls back to the URL when there is no title', () => {
    render(<LinkCard link={{ ...base, title: null }} />)

    expect(screen.getByRole('link', { name: base.url })).toBeInTheDocument()
  })
})

describe('LinkCard actions', () => {
  it('shows no buttons without handlers', () => {
    render(<LinkCard link={base} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('calls onEdit and onDelete with the link; the buttons are named after it', () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    render(<LinkCard link={{ ...base, title: null }} onEdit={onEdit} onDelete={onDelete} />)

    fireEvent.click(screen.getByRole('button', { name: `Edit ${base.url}` }))
    fireEvent.click(screen.getByRole('button', { name: `Delete ${base.url}` }))

    expect(onEdit).toHaveBeenCalledWith({ ...base, title: null })
    expect(onDelete).toHaveBeenCalledWith({ ...base, title: null })
    expect(screen.getByRole('button', { name: `Edit ${base.url}` })).toHaveTextContent('Edit')
  })
})
