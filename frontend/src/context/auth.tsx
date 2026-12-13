import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, token, SIGNED_OUT, type User } from '../services/api'
type Ctx = {
  user: User | null
  login: (e: string, p: string) => Promise<void>
  register: (n: string, e: string, p: string) => Promise<void>
  logout: () => void
  updateUser: (u: User) => void
}
const C = createContext<Ctx>(null!)
const saved = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem('sh_user') || 'null')
  } catch {
    return null
  }
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(token.get() ? saved() : null)
  useEffect(() => {
    const signedOut = () => setUser(null)
    window.addEventListener(SIGNED_OUT, signedOut)
    return () => window.removeEventListener(SIGNED_OUT, signedOut)
  }, [])
  const done = (r: { data: { token: string; user: User } }) => {
    token.set(r.data.token)
    localStorage.setItem('sh_user', JSON.stringify(r.data.user))
    setUser(r.data.user)
  }
  return (
    <C.Provider
      value={{
        user,
        login: async (e, p) => done(await api.login({ email: e, password: p })),
        register: async (n, e, p) => done(await api.register({ name: n, email: e, password: p })),
        updateUser: (u) => {
          localStorage.setItem('sh_user', JSON.stringify(u))
          setUser(u)
        },
        logout: () => {
          token.clear()
          localStorage.removeItem('sh_user')
          setUser(null)
        },
      }}
    >
      {children}
    </C.Provider>
  )
}
export const useAuth = () => useContext(C)
