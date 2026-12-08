import axios from "axios"

import { toApiRequestError } from "./errors"
import { tokenStorage } from "./token"

let onUnauthorized: (() => void) | null = null

/**
 * Qué hacer cuando la sesión deja de ser válida (ej. ir a /login).
 * Lo registra el AuthContext; el cliente no conoce el router.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

/** Cliente único de la API. NGINX hace proxy de /api al backend. */
export const api = axios.create({ baseURL: "/api" })

// Agrega el JWT a cada petición.
api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.set("Authorization", `Bearer ${token}`)
  return config
})

// Convierte errores a ApiRequestError y cierra sesión si el token ya no sirve.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Las cancelaciones (AbortController, usadas por G) pasan tal cual.
    if (axios.isCancel(error)) return Promise.reject(error)

    const apiError = toApiRequestError(error)
    // Un login con clave incorrecta también es 401: ahí NO se cierra sesión.
    if (apiError.status === 401 && apiError.code !== "INVALID_CREDENTIALS") {
      tokenStorage.clear()
      onUnauthorized?.()
    }
    return Promise.reject(apiError)
  },
)
