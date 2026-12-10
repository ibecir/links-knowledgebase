import { useCallback, useEffect, useRef, useState } from 'react'
import { listLinks } from '../services/api'

export const PAGE_SIZE = 20

const INITIAL = {
  links: [],
  status: 'loading', // "loading" | "error" | "ready"
  error: null,
  hasMore: false,
  loadingMore: false,
  loadMoreError: null,
}

// Links newest first, loaded PAGE_SIZE at a time. scope: "mine", "shared" or "team" (with teamId).
export function useLinks(scope = 'mine', teamId) {
  const [state, setState] = useState(INITIAL)
  // Each first-page load gets a number, so a slow older response cannot overwrite a newer one.
  const loadId = useRef(0)

  const load = useCallback(async () => {
    const id = ++loadId.current
    setState(INITIAL)
    try {
      const page = await listLinks({ scope, teamId, limit: PAGE_SIZE, offset: 0 })
      if (id !== loadId.current) return
      setState({ ...INITIAL, links: page, status: 'ready', hasMore: page.length === PAGE_SIZE })
    } catch (error) {
      if (id !== loadId.current) return
      setState({ ...INITIAL, status: 'error', error })
    }
  }, [scope, teamId])

  useEffect(() => {
    load()
  }, [load])

  const offset = state.links.length
  const busy = state.status !== 'ready' || state.loadingMore

  const loadMore = useCallback(async () => {
    if (busy) return
    const id = loadId.current
    setState((s) => ({ ...s, loadingMore: true, loadMoreError: null }))
    try {
      const page = await listLinks({ scope, teamId, limit: PAGE_SIZE, offset })
      if (id !== loadId.current) return
      setState((s) => ({
        ...s,
        links: [...s.links, ...page],
        hasMore: page.length === PAGE_SIZE,
        loadingMore: false,
      }))
    } catch (error) {
      if (id !== loadId.current) return
      setState((s) => ({ ...s, loadingMore: false, loadMoreError: error }))
    }
  }, [busy, offset, scope, teamId])

  // A link the user just created goes to the top (the API lists newest first, too).
  const addLink = useCallback((link) => {
    setState((s) => (s.status === 'ready' ? { ...s, links: [link, ...s.links] } : s))
  }, [])

  // An edited link stays in place: the list is ordered by created_at, which does not change.
  const replaceLink = useCallback((link) => {
    setState((s) => ({ ...s, links: s.links.map((l) => (l.id === link.id ? link : l)) }))
  }, [])

  const removeLink = useCallback((id) => {
    setState((s) => ({ ...s, links: s.links.filter((l) => l.id !== id) }))
  }, [])

  return { ...state, retry: load, loadMore, addLink, replaceLink, removeLink }
}
