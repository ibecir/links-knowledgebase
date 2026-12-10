import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StatusBadge from './StatusBadge'

describe('StatusBadge', () => {
  it('shows pending in yellow', () => {
    render(<StatusBadge status="pending" />)

    const badge = screen.getByText('pending')
    expect(badge.className).toContain('bg-accent/15')
    expect(badge.querySelector('.bg-accent')).not.toBeNull()
  })

  it('falls back to a neutral style for statuses it does not know yet', () => {
    render(<StatusBadge status="ready" />)

    const badge = screen.getByText('ready')
    expect(badge.className).toContain('bg-muted/10')
    expect(badge.className).not.toContain('bg-accent')
  })
})
