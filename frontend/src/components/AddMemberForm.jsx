import { useId, useState } from 'react'
import { addTeamMember } from '../services/api'
import { input, primaryButton } from './styles'

const MAX_EMAIL_LENGTH = 320

// The API's simple rule (services/users.py): something@something.something, no spaces.
export function emailError(email) {
  if (!email) return 'Enter an email'
  if (email.length > MAX_EMAIL_LENGTH || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return 'Enter a valid email'
  return null
}

// The owner's inline "Add member" form on a team card.
export default function AddMemberForm({ team, onAdded }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [adding, setAdding] = useState(false)
  const id = useId()

  async function handleSubmit(event) {
    event.preventDefault()
    const prepared = email.trim().toLowerCase()
    const found = emailError(prepared)
    setError(found)
    if (found) return

    setAdding(true)
    try {
      const member = await addTeamMember(team.id, prepared)
      setAdding(false)
      setEmail('')
      onAdded(member)
    } catch (err) {
      setAdding(false)
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1">
      <label htmlFor={`${id}-email`} className="text-sm font-medium">
        Add member
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="off"
          placeholder="name@example.com"
          value={email}
          disabled={adding}
          onChange={(event) => {
            setEmail(event.target.value)
            setError(null)
          }}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-email-error` : undefined}
          className={input}
        />
        <button
          type="submit"
          disabled={adding}
          aria-label={`Add member to ${team.name}`}
          className={`${primaryButton} shrink-0`}
        >
          {adding ? 'Adding…' : 'Add'}
        </button>
      </div>
      {error && (
        <span id={`${id}-email-error`} role="alert" className="text-sm text-primary">
          {error}
        </span>
      )}
    </form>
  )
}
