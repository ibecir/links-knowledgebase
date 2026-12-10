import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useUserStore } from '../context/userStore'
import { ANA, jsonResponse, mockFetch, renderApp } from '../test/utils'

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

function submit(email) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignIn page', () => {
  it('signs in, stores the token and user, and shows My links', async () => {
    const fetchMock = mockFetch((url, options) => {
      if (url.endsWith('/session')) return jsonResponse(201, { access_token: 'new-token', token_type: 'bearer', user: ANA })
      if (url.endsWith('/health')) return jsonResponse(200, { status: 'ok', database: 'ok' })
      return jsonResponse(200, [])
    })
    renderApp('/signin')

    submit('  Ana@Example.com ')

    expect(await screen.findByRole('heading', { name: 'My links' })).toBeInTheDocument()
    expect(useUserStore.getState()).toMatchObject({ token: 'new-token', user: ANA })
    const sessionCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/session'))
    expect(JSON.parse(sessionCall[1].body)).toEqual({ email: 'Ana@Example.com' }) // the email input trims; the API lowercases
  })

  it('shows the API error and stays signed out', async () => {
    mockFetch((url) =>
      url.endsWith('/session')
        ? jsonResponse(422, { detail: 'Validation error', errors: [{ msg: 'Value error, Invalid email' }] })
        : jsonResponse(200, { status: 'ok', database: 'ok' }),
    )
    renderApp('/signin')

    submit('nope')

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    expect(useUserStore.getState().token).toBeNull()
  })

  it('shows a loading state while signing in', async () => {
    const pending = deferred()
    mockFetch((url) => (url.endsWith('/session') ? pending.promise : jsonResponse(200, { status: 'ok', database: 'ok' })))
    renderApp('/signin')

    submit('ana@example.com')

    const button = screen.getByRole('button', { name: 'Signing in…' })
    expect(button).toBeDisabled()

    pending.resolve(jsonResponse(200, { access_token: 't', token_type: 'bearer', user: ANA }))
    expect(await screen.findByRole('heading', { name: 'My links' })).toBeInTheDocument()
  })

  it('shows a readable message when the API is unreachable', async () => {
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    renderApp('/signin')

    submit('ana@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the API. Is the backend running?')
  })
})
