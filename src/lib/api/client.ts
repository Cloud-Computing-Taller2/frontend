import axios from "axios"

import { toApiRequestError } from "./errors"
import { tokenStorage } from "./token"

let onUnauthorized: (() => void) | null = null

/**
 * Registra qué hacer cuando la sesión expira o el token no es válido
 * (por ej: redirigir a /login).
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

/** Cliente para todas las peticiones a la API. */
export const api = axios.create({ baseURL: "/api" })

// Agrega el token JWT a cada petición.
api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.set("Authorization", `Bearer ${token}`)
  return config
})

// Transforma los errores al formato { code, message } y cierra la sesión
// si el token ya no es válido.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Si la petición fue cancelada, se devuelve el error sin cambios.
    if (axios.isCancel(error)) return Promise.reject(error)

    const apiError = toApiRequestError(error)
    // INVALID_CREDENTIALS también es 401, pero es un login fallido,
    // no una sesión expirada.
    if (apiError.status === 401 && apiError.code !== "INVALID_CREDENTIALS") {
      tokenStorage.clear()
      onUnauthorized?.()
    }
    return Promise.reject(apiError)
  },
)
