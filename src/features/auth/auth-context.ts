import { createContext, useContext } from "react"

import type { AuthUser } from "./api"

/** loading: se está recuperando la sesión al cargar la página. */
export type AuthStatus = "loading" | "authenticated" | "anonymous"

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error("useAuth debe usarse dentro de <AuthProvider>")
  return value
}
