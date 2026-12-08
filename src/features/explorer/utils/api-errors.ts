import { ApiRequestError } from "@/lib/api"
// Por ahora no se exporta desde "@/lib/api"; se cambiará cuando lo haga.
import { isApiErrorBody } from "@/lib/api/errors"

import type { ApiErrorCode } from "../types"

export const GENERIC_ERROR_MESSAGE =
  "Ocurrió un error inesperado. Inténtalo de nuevo."

/**
 * Mensaje para mostrar al usuario. El de la API ya viene en español; si el
 * error no viene de la API, se usa uno genérico (nunca un mensaje técnico)
 * y el error original va a la consola para poder diagnosticarlo.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError || isApiErrorBody(error)) {
    return error.message
  }
  console.error("[explorer] Error inesperado:", error)
  return GENERIC_ERROR_MESSAGE
}

/** Código del error de la API, o null si no viene de la API. */
export function getErrorCode(error: unknown): string | null {
  if (error instanceof ApiRequestError || isApiErrorBody(error)) {
    return error.code
  }
  return null
}

/** true si el error de la API tiene ese código. */
export function hasErrorCode(error: unknown, code: ApiErrorCode): boolean {
  return getErrorCode(error) === code
}
