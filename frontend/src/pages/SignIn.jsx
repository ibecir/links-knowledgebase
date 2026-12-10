import { useState } from 'react'
import { useNavigate } from 'react-router'
import ApiStatus from '../components/ApiStatus'
import { useUserStore } from '../context/userStore'
import { signIn as requestSignIn } from '../services/api'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const signIn = useUserStore((state) => state.signIn)
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const { access_token: token, user } = await requestSignIn(email)
      signIn(token, user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold sm:text-xl">Sign in with your email</h2>
        <p className="mt-1 text-sm text-muted">No password needed. A new email creates a new account.</p>

        {/* noValidate: the API checks the email and its message is shown below. */}
        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1 text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'signin-error' : undefined}
              className="rounded-lg border border-muted/40 bg-surface px-3 py-2 text-base font-normal text-ink placeholder:text-muted/70 focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-primary px-4 py-2 font-medium text-surface transition-opacity hover:opacity-90 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {error && (
          <p id="signin-error" role="alert" className="mt-3 text-sm text-primary">
            {error}
          </p>
        )}
      </section>

      <ApiStatus />
    </div>
  )
}
