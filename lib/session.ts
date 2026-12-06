import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

// The API keeps the session token in an httpOnly cookie that scripts can't
// read (see the API's README, "Browser sessions"). This store only
// remembers that the user signed in and until when, so pages can decide
// between the sign-in page and loading the user without a request. It
// holds nothing secret; the API decides who is signed in.
interface SessionState {
  expiry: string | null
  setSession: (expiry: string) => void
  clear: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      expiry: null,
      setSession: (expiry) => set({ expiry }),
      clear: () => set({ expiry: null }),
    }),
    {
      name: 'renewable-buddy-admin.session',
      version: 1,
      // Sessions from before the cookie (version 0) held the token itself;
      // drop them so the token isn't kept around.
      migrate: () => ({ expiry: null }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
)

/** Whether the user signed in and the session hasn't expired. */
export function isSignedIn(expiry = useSession.getState().expiry): boolean {
  if (!expiry) return false
  if (new Date(expiry).getTime() <= Date.now()) {
    useSession.getState().clear()
    return false
  }
  return true
}

/**
 * For components: true while the user is signed in. An expired session is
 * cleared by the API client (isSignedIn) before its next request, and a
 * session the API no longer knows ends with that request's 401.
 */
export function useSignedIn(): boolean {
  return useSession((s) => s.expiry !== null)
}
