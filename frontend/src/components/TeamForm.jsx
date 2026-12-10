import { useId, useState } from 'react'
import { createTeam, renameTeam } from '../services/api'
import { input, primaryButton, secondaryButton } from './styles'

export const MAX_TEAM_NAME_LENGTH = 100

// The API's rule (see specs/tech-stack.md): trimmed, 1–100 characters.
export function teamNameError(name) {
  const trimmed = name.trim()
  if (!trimmed) return 'Enter a team name'
  if (trimmed.length > MAX_TEAM_NAME_LENGTH) return `Team name is too long (max ${MAX_TEAM_NAME_LENGTH} characters)`
  return null
}

// Creates a team, or renames `team` when it is given.
export default function TeamForm({ team = null, onSaved, onCancel, onSavingChange = () => {} }) {
  const [name, setName] = useState(team?.name ?? '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState(null)
  const id = useId()

  function setBusy(value) {
    setSaving(value)
    onSavingChange(value)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = teamNameError(name)
    setError(found)
    setApiError(null)
    if (found) return

    const trimmed = name.trim()
    // Renaming without a change: nothing to send.
    if (team && trimmed === team.name) {
      onSaved(team)
      return
    }

    setBusy(true)
    try {
      const saved = team ? await renameTeam(team.id, trimmed) : await createTeam(trimmed)
      setBusy(false)
      onSaved(saved)
    } catch (err) {
      setBusy(false)
      setApiError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset disabled={saving} className="flex flex-col gap-1">
        <label htmlFor={`${id}-name`} className="text-sm font-medium">
          Team name
        </label>
        <input
          id={`${id}-name`}
          type="text"
          name="name"
          autoComplete="off"
          placeholder="Study group"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-name-error` : undefined}
          className={input}
        />
        {error && (
          <span id={`${id}-name-error`} className="text-sm text-primary">
            {error}
          </span>
        )}
      </fieldset>

      {apiError && (
        <p role="alert" className="text-sm text-primary">
          {apiError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? 'Saving…' : team ? 'Save changes' : 'Create team'}
        </button>
      </div>
    </form>
  )
}
