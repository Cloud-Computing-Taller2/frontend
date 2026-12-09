/**
 * Convierte el estado de la consulta de contenido en lo que espera
 * ExplorerPage: status y los textos del estado de error.
 */
import { ApiRequestError } from "@/lib/api"

import { getErrorCode, getErrorMessage } from "./api-errors"

import type { ExplorerStatus } from "../explorer-page"
import type { ApiErrorCode } from "../types"

/**
 * Si ya hay datos se muestran, aunque un refresco posterior haya fallado
 * (por ejemplo, sin conexión justo después de renombrar). El estado de
 * error es solo para cuando no hay nada que mostrar.
 */
export function toExplorerStatus(query: {
  data?: unknown
  error: unknown
}): ExplorerStatus {
  if (query.data !== undefined) return "success"
  if (query.error) return "error"
  return "loading"
}

export interface ContentsErrorText {
  title: string
  /** El message de la API, que ya viene en español. */
  message: string
  /** false si reintentar no cambiaría nada (no existe o no hay acceso). */
  retryable: boolean
}

const NOT_FOUND_CODES: readonly string[] = [
  "RESOURCE_NOT_FOUND",
  "FOLDER_NOT_FOUND",
  "INVALID_ID",
] satisfies ApiErrorCode[]

/** Título y mensaje para el error al cargar una carpeta. */
export function getContentsErrorText(error: unknown): ContentsErrorText {
  const message = getErrorMessage(error)
  const code = getErrorCode(error)

  if (code !== null && NOT_FOUND_CODES.includes(code)) {
    return { title: "No encontramos esta carpeta", message, retryable: false }
  }
  if (code === "FORBIDDEN") {
    return {
      title: "No tienes acceso a esta carpeta",
      message,
      retryable: false,
    }
  }
  if (error instanceof ApiRequestError && error.status === 401) {
    return { title: "Tu sesión expiró", message, retryable: false }
  }
  if (code === "NETWORK_ERROR") {
    return { title: "Sin conexión con el servidor", message, retryable: true }
  }
  return { title: "No se pudo cargar la carpeta", message, retryable: true }
}
