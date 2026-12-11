import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createShare, deleteShare, listShares, listTeams, updateShare } from '../services/api'
import { emailError } from './AddMemberForm'
import { input, primaryButton, secondaryButton, textAction } from './styles'

const select =
  'rounded-lg border border-muted/40 bg-surface px-2 py-2 text-sm text-ink focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:opacity-60'

const targetName = (share) => (share.user ? share.user.email : share.team.name)

// The body of the "Share link" modal: share with a person or a team, and change or revoke current shares.
export default function ShareDialog({ link, onClose }) {
  const [state, setState] = useState({ status: 'loading', error: null, shares: [], teams: [] })
  const loadId = useRef(0)

  const load = useCallback(async () => {
    const id = ++loadId.current
    setState({ status: 'loading', error: null, shares: [], teams: [] })
    try {
      const [shares, teams] = await Promise.all([listShares(link.id), listTeams()])
      if (id === loadId.current) setState({ status: 'ready', error: null, shares, teams })
    } catch (error) {
      if (id === loadId.current) setState({ status: 'error', error, shares: [], teams: [] })
    }
  }, [link.id])

  useEffect(() => {
    load()
  }, [load])

  const setShares = (fn) => setState((s) => ({ ...s, shares: fn(s.shares) }))

  return (
    <div className="flex flex-col gap-5">
      <p className="break-words text-sm text-muted">{link.title || link.url}</p>

      {state.status === 'loading' && (
        <p role="status" className="text-muted">
          Loading shares…
        </p>
      )}

      {state.status === 'error' && (
        <div role="alert" className="flex flex-col gap-2">
          <p className="font-medium">Could not load the shares</p>
          <p className="text-sm text-muted">{state.error.message}</p>
          <button type="button" onClick={load} className={`${primaryButton} self-start`}>
            Retry
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <ShareForm link={link} teams={state.teams} onShared={(share) => setShares((all) => [...all, share])} />
          <ShareList
            link={link}
            shares={state.shares}
            onChanged={(share) => setShares((all) => all.map((s) => (s.id === share.id ? share : s)))}
            onRevoked={(id) => setShares((all) => all.filter((s) => s.id !== id))}
          />
        </>
      )}

      <div className="flex justify-end">
        <button type="button" onClick={onClose} className={secondaryButton}>
          Done
        </button>
      </div>
    </div>
  )
}

function ShareForm({ link, teams, onShared }) {
  const [kind, setKind] = useState('person') // "person" | "team"
  const [email, setEmail] = useState('')
  const [teamId, setTeamId] = useState(teams[0] ? String(teams[0].id) : '')
  const [permission, setPermission] = useState('view')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const id = useId()
  const emailRef = useRef(null)
  const noTeams = kind === 'team' && teams.length === 0

  // The form mounts once the shares have loaded: start typing the email right away (D3).
  // Only on mount, so switching back to Person with the arrow keys does not move focus.
  useEffect(() => {
    emailRef.current?.focus()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    let target
    if (kind === 'person') {
      const prepared = email.trim().toLowerCase()
      const found = emailError(prepared)
      if (found) return setError(found)
      target = { email: prepared }
    } else {
      if (!teamId) return
      target = { teamId: Number(teamId) }
    }

    setSaving(true)
    try {
      const share = await createShare(link.id, { ...target, permission })
      setSaving(false)
      setEmail('')
      onShared(share)
    } catch (err) {
      setSaving(false)
      setError(err.message)
    }
  }

  const choice = (value, label) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="radio"
        name={`${id}-kind`}
        value={value}
        checked={kind === value}
        onChange={() => {
          setKind(value)
          setError(null)
        }}
        className="accent-primary"
      />
      {label}
    </label>
  )

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <fieldset disabled={saving} className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Share with</legend>
        <div className="flex gap-4">
          {choice('person', 'Person')}
          {choice('team', 'Team')}
        </div>

        {kind === 'person' ? (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-email`} className="text-sm font-medium">
              Email
            </label>
            <input
              ref={emailRef}
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError(null)
              }}
              aria-invalid={error ? 'true' : undefined}
              className={input}
            />
          </div>
        ) : noTeams ? (
          <p className="text-sm text-muted">You are not in any team yet. Create one on the Teams page.</p>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-team`} className="text-sm font-medium">
              Team
            </label>
            <select id={`${id}-team`} value={teamId} onChange={(event) => setTeamId(event.target.value)} className={select}>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-permission`} className="text-sm font-medium">
              Permission
            </label>
            <select
              id={`${id}-permission`}
              value={permission}
              onChange={(event) => setPermission(event.target.value)}
              className={select}
            >
              <option value="view">view</option>
              <option value="edit">edit</option>
            </select>
          </div>
          <button type="submit" disabled={saving || noTeams} className={`${primaryButton} ml-auto`}>
            {saving ? 'Sharing…' : 'Share'}
          </button>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-primary">
          {error}
        </p>
      )}
    </form>
  )
}

function ShareList({ link, shares, onChanged, onRevoked }) {
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState(null)

  async function run(share, work) {
    setBusyId(share.id)
    setError(null)
    try {
      await work()
    } catch (err) {
      // 404: the share is already gone (e.g. revoked in another tab).
      if (err.status === 404) onRevoked(share.id)
      else setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const change = (share, permission) =>
    run(share, async () => onChanged(await updateShare(link.id, share.id, permission)))
  const revoke = (share) =>
    run(share, async () => {
      await deleteShare(link.id, share.id)
      onRevoked(share.id)
    })

  return (
    <section aria-label="Current shares" className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">Shared with</h3>
      {shares.length === 0 ? (
        <p className="text-sm text-muted">Not shared yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-muted/15">
          {shares.map((share) => {
            const name = targetName(share)
            const busy = busyId === share.id
            return (
              // Phones: the name on its own line, the controls under it. From sm up: one row.
              <li key={share.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 sm:flex-nowrap">
                <span className="min-w-0 basis-full text-sm sm:flex-1 sm:basis-auto">
                  <span className={share.team ? 'break-words' : 'break-all'}>{name}</span>
                  {share.team && <span className="ml-2 whitespace-nowrap text-xs text-muted">team</span>}
                </span>
                <select
                  aria-label={`Permission for ${name}`}
                  value={share.permission}
                  disabled={busy}
                  onChange={(event) => change(share, event.target.value)}
                  className={select}
                >
                  <option value="view">view</option>
                  <option value="edit">edit</option>
                </select>
                <button
                  type="button"
                  onClick={() => revoke(share)}
                  disabled={busy}
                  aria-label={`Revoke ${name}`}
                  className={`${textAction} shrink-0`}
                >
                  Revoke
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm text-primary">
          {error}
        </p>
      )}
    </section>
  )
}
