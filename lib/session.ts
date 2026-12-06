import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

// The API issues 24-hour bearer tokens. The token is kept in localStorage
// so a reload keeps the user signed in.
interface SessionState {
  token: string | null
  expiry: string | null
  setSession: (token: string, expiry: string) => void
  clear: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      expiry: null,
      setSession: (token, expiry) => set({ token, expiry }),
      clear: () => set({ token: null, expiry: null }),
    }),
    {
      name: 'renewable-buddy-admin.session',
      storage: createJSONStorage(() => localStorage),
    },
  ),
)

/** The current token, or null if there is none or it has expired. */
export function currentToken(): string | null {
  const { token, expiry } = useSession.getState()
  if (!token) return null
  if (expiry && new Date(expiry).getTime() <= Date.now()) {
    useSession.getState().clear()
    return null
  }
  return token
}
