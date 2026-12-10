import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { useUserStore } from '../context/userStore'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  useUserStore.setState({ token: null, user: null })
  localStorage.clear()
})
