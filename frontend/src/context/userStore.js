import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// The signed-in user and their sign-in token (a JWT), kept in localStorage across reloads.
// Server data (links, teams…) does not belong here: it lives in hooks.
export const useUserStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: 'link-manager-user',
      partialize: ({ token, user }) => ({ token, user }),
    },
  ),
)
