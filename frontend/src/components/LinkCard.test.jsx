import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LinkCard from './LinkCard'

const base = {
  id: 1,
  url: 'https://docs.example.com/guide?x=1',
  title: 'The guide',
  status: 'pending',
  owner_id: 1,
  owner_email: 'ana@example.com',
  permission: 'owner',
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

describe('LinkCard permissions', () => {
  const handlers = () => ({ onEdit: vi.fn(), onDelete: vi.fn(), onShare: vi.fn() })

  it('the owner gets Edit, Share and Delete, and no "Shared by" or permission badge', () => {
    const h = handlers()
    render(<LinkCard link={base} {...h} />)

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit', 'Share', 'Delete'])
    fireEvent.click(screen.getByRole('button', { name: 'Share The guide' }))
    expect(h.onShare).toHaveBeenCalledWith(base)
    expect(screen.queryByText(/Shared by/)).not.toBeInTheDocument()
    expect(screen.queryByText('owner')).not.toBeInTheDocument()
  })

  it('edit: "Shared by", an edit badge and only Edit', () => {
    render(<LinkCard link={{ ...base, permission: 'edit', owner_email: 'bob@example.com' }} {...handlers()} />)

    expect(screen.getByText('Shared by bob@example.com')).toBeInTheDocument()
    expect(screen.getByText('edit')).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit'])
  })

  it('view: "Shared by", a view badge and no buttons', () => {
    render(<LinkCard link={{ ...base, permission: 'view', owner_email: 'bob@example.com' }} {...handlers()} />)

    expect(screen.getByText('Shared by bob@example.com')).toBeInTheDocument()
    expect(screen.getByText('view')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('LinkCard on phones', () => {
  it('action buttons are at least 36px tall below sm', () => {
    render(<LinkCard link={base} onEdit={vi.fn()} onDelete={vi.fn()} onShare={vi.fn()} />)

    for (const button of screen.getAllByRole('button')) expect(button).toHaveClass('min-h-9', 'sm:min-h-0')
  })

  it('shows the full owner email for shared links', () => {
    const email = 'someone.with.a.very.long.email.address@university-example.edu'
    render(<LinkCard link={{ ...base, permission: 'view', owner_email: email }} />)

    expect(screen.getByText(`Shared by ${email}`)).toHaveClass('break-all')
  })
})
