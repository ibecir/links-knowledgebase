import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockFetch, signInAs } from '../test/utils'
import LinkForm, { prepareUrl, urlError } from './LinkForm'

describe('prepareUrl', () => {
  it.each([
    ['  https://example.com/a  ', 'https://example.com/a'],
    ['HTTP://Example.com', 'HTTP://Example.com'],
    ['example.com/docs', 'https://example.com/docs'],
    ['www.example.com', 'https://www.example.com'],
    ['localhost:3000/x', 'https://localhost:3000/x'],
    ['ftp://example.com', 'ftp://example.com'],
    ['mailto:ana@example.com', 'mailto:ana@example.com'],
    ['   ', ''],
  ])('%j → %j', (raw, expected) => {
    expect(prepareUrl(raw)).toBe(expected)
  })
})

describe('urlError', () => {
  it.each([
    ['', 'Enter a URL'],
    ['ftp://example.com', 'Use an http:// or https:// URL'],
    ['mailto:ana@example.com', 'Use an http:// or https:// URL'],
    ['javascript:alert(1)', 'Use an http:// or https:// URL'],
    ['https:/example.com', 'Enter a valid URL'],
    ['https://', 'Enter a valid URL'],
    ['https://exa mple.com', 'Enter a valid URL'],
    ['http://[::1', 'Enter a valid URL'],
    [`https://example.com/${'a'.repeat(2048)}`, 'URL is too long (max 2048 characters)'],
  ])('%j → %j', (url, message) => {
    expect(urlError(url)).toBe(message)
  })

  it.each(['https://example.com', 'HTTPS://Example.com/Path?q=1', 'http://localhost:3000/x'])('%j is fine', (url) => {
    expect(urlError(url)).toBeNull()
  })
})

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

function renderForm(props = {}) {
  const handlers = { onSaved: vi.fn(), onCancel: vi.fn(), onSavingChange: vi.fn(), ...props }
  render(<LinkForm {...handlers} />)
  return handlers
}

function fill(url, title) {
  fireEvent.change(screen.getByLabelText('URL'), { target: { value: url } })
  if (title !== undefined) fireEvent.change(screen.getByLabelText(/Title/), { target: { value: title } })
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Add link' }))

describe('LinkForm', () => {
  it('adds https:// and sends the link, then reports the saved link', async () => {
    signInAs()
    const saved = { id: 9, url: 'https://example.com/docs', title: 'Docs', status: 'pending' }
    const fetchMock = mockFetch(() => jsonResponse(201, saved))
    const { onSaved } = renderForm()

    fill('example.com/docs', 'Docs')
    submit()

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ url: 'https://example.com/docs', title: 'Docs' })
  })

  it('shows the URL error under the field and sends nothing', () => {
    const fetchMock = mockFetch(() => jsonResponse(201, {}))
    renderForm()

    submit()
    expect(screen.getByText('Enter a URL')).toBeInTheDocument()

    fill('ftp://example.com')
    submit()

    const field = screen.getByLabelText('URL')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Use an http:// or https:// URL')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('clears the URL error when the user types', () => {
    mockFetch(() => jsonResponse(201, {}))
    renderForm()

    submit()
    fill('e')

    expect(screen.queryByText('Enter a URL')).not.toBeInTheDocument()
  })

  it('rejects a title over 500 characters', () => {
    const fetchMock = mockFetch(() => jsonResponse(201, {}))
    renderForm()

    fill('https://example.com', 'a'.repeat(501))
    submit()

    expect(screen.getByText('Title is too long (max 500 characters)')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows Saving… and disables the form while saving', async () => {
    const pending = deferred()
    mockFetch(() => pending.promise)
    const { onSaved, onSavingChange } = renderForm()

    fill('https://example.com')
    submit()

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByLabelText('URL')).toBeDisabled()
    expect(onSavingChange).toHaveBeenLastCalledWith(true)

    pending.resolve(jsonResponse(201, { id: 1 }))
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(onSavingChange).toHaveBeenLastCalledWith(false)
  })

  it('shows an API error and keeps what was typed', async () => {
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    const { onSaved } = renderForm()

    fill('https://example.com', 'Kept')
    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the API. Is the backend running?')
    expect(screen.getByLabelText('URL')).toHaveValue('https://example.com')
    expect(screen.getByLabelText(/Title/)).toHaveValue('Kept')
    expect(screen.getByRole('button', { name: 'Add link' })).toBeEnabled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('Cancel calls onCancel', () => {
    const { onCancel } = renderForm()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('LinkForm in edit mode', () => {
  const link = { id: 7, url: 'https://example.com/a', title: 'Old title', status: 'pending' }

  it('starts with the link values and a Save changes button', () => {
    renderForm({ link })

    expect(screen.getByLabelText('URL')).toHaveValue('https://example.com/a')
    expect(screen.getByLabelText(/Title/)).toHaveValue('Old title')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it('PATCHes the link and reports the saved version', async () => {
    signInAs()
    const saved = { ...link, url: 'https://example.com/b', title: null }
    const fetchMock = mockFetch(() => jsonResponse(200, saved))
    const { onSaved } = renderForm({ link })

    fill('example.com/b', '  ')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved))
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/links/7')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ url: 'https://example.com/b', title: '  ' })
  })

  it('sends nothing when nothing changed', () => {
    const fetchMock = mockFetch(() => jsonResponse(200, link))
    const { onSaved } = renderForm({ link: { ...link, title: null } })

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(fetchMock).not.toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledWith({ ...link, title: null })
  })

  it('checks the URL like when adding', () => {
    const fetchMock = mockFetch(() => jsonResponse(200, link))
    renderForm({ link })

    fill('ftp://example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(screen.getByText('Use an http:// or https:// URL')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
