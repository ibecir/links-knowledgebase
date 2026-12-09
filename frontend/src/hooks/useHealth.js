import { useCallback, useEffect, useState } from 'react'
import { getHealth } from '../services/api'

// status: "loading" | "ok" | "error"
export function useHealth() {
  const [state, setState] = useState({ status: 'loading', error: null })

  const check = useCallback(async () => {
    setState({ status: 'loading', error: null })
    try {
      await getHealth()
      setState({ status: 'ok', error: null })
    } catch (error) {
      setState({ status: 'error', error })
    }
  }, [])

  useEffect(() => {
    check()
  }, [check])

  return { ...state, retry: check }
}
