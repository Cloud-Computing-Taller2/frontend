import { useCallback, useEffect, useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { setUnauthorizedHandler, tokenStorage } from "@/lib/api"

import { getMe, loginRequest } from "./api"
import { AuthContext } from "./auth-context"

import type { ReactNode } from "react"
import type { AuthUser } from "./api"
import type { AuthContextValue, AuthStatus } from "./auth-context"

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStorage.get() ? "loading" : "anonymous",
  )

  // Al cargar la página, si hay un token guardado se recupera el usuario.
  useEffect(() => {
    if (!tokenStorage.get()) return
    let active = true
    getMe()
      .then((me) => {
        if (!active) return
        setUser(me)
        setStatus("authenticated")
      })
      .catch(() => {
        // Si fue un 401, el cliente de API ya cerró la sesión.
        if (active) setStatus("anonymous")
      })
    return () => {
      active = false
    }
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setStatus("anonymous")
    // Borra los datos en caché, para que otro usuario no los vea.
    queryClient.clear()
    void navigate({ to: "/login", replace: true })
  }, [navigate, queryClient])

  // Si la API responde 401 (token vencido o inválido), se cierra la sesión.
  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await loginRequest(username, password)
      tokenStorage.set(result.accessToken)
      queryClient.clear()
      setUser(result.user)
      setStatus("authenticated")
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout }),
    [user, status, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
