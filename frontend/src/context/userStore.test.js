import { describe, expect, it } from 'vitest'
import { useUserStore } from './userStore'

const user = { id: 1, email: 'ana@example.com', created_at: '2026-12-10T10:00:00Z' }

describe('userStore', () => {
  it('starts signed out', () => {
    expect(useUserStore.getState()).toMatchObject({ token: null, user: null })
  })

  it('signIn stores the token and user, and persists them to localStorage', () => {
    useUserStore.getState().signIn('tok', user)

    expect(useUserStore.getState()).toMatchObject({ token: 'tok', user })
    const saved = JSON.parse(localStorage.getItem('link-manager-user'))
    expect(saved.state).toEqual({ token: 'tok', user })
  })

  it('signOut clears the token and user', () => {
    useUserStore.getState().signIn('tok', user)
    useUserStore.getState().signOut()

    expect(useUserStore.getState()).toMatchObject({ token: null, user: null })
    expect(JSON.parse(localStorage.getItem('link-manager-user')).state).toEqual({ token: null, user: null })
  })

  it('restores the saved user on rehydrate', async () => {
    localStorage.setItem('link-manager-user', JSON.stringify({ state: { token: 'saved', user }, version: 0 }))

    await useUserStore.persist.rehydrate()

    expect(useUserStore.getState()).toMatchObject({ token: 'saved', user })
  })
})
