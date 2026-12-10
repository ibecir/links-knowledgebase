import { useCallback, useEffect, useRef, useState } from 'react'
import { listTeams } from '../services/api'

const INITIAL = { teams: [], status: 'loading', error: null } // status: "loading" | "error" | "ready"

const byEmail = (a, b) => a.email.localeCompare(b.email)

// The teams the current user belongs to, newest first, with their members. Not paged.
export function useTeams() {
  const [state, setState] = useState(INITIAL)
  // A slow older response cannot overwrite a newer one.
  const loadId = useRef(0)

  const load = useCallback(async () => {
    const id = ++loadId.current
    setState(INITIAL)
    try {
      const teams = await listTeams()
      if (id === loadId.current) setState({ ...INITIAL, teams, status: 'ready' })
    } catch (error) {
      if (id === loadId.current) setState({ ...INITIAL, status: 'error', error })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const update = useCallback((fn) => setState((s) => ({ ...s, teams: fn(s.teams) })), [])

  // A new team goes to the top (the API lists newest first, too).
  const addTeam = useCallback((team) => update((teams) => [team, ...teams]), [update])
  // A renamed team stays in place.
  const replaceTeam = useCallback((team) => update((teams) => teams.map((t) => (t.id === team.id ? team : t))), [update])
  const removeTeam = useCallback((id) => update((teams) => teams.filter((t) => t.id !== id)), [update])

  // Members stay ordered by email, as the API returns them.
  const addMember = useCallback(
    (teamId, member) =>
      update((teams) =>
        teams.map((t) =>
          t.id === teamId && !t.members.some((m) => m.id === member.id)
            ? { ...t, members: [...t.members, member].sort(byEmail) }
            : t,
        ),
      ),
    [update],
  )
  const removeMember = useCallback(
    (teamId, userId) =>
      update((teams) => teams.map((t) => (t.id === teamId ? { ...t, members: t.members.filter((m) => m.id !== userId) } : t))),
    [update],
  )

  return { ...state, retry: load, addTeam, replaceTeam, removeTeam, addMember, removeMember }
}
