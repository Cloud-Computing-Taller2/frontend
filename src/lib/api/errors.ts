import axios from "axios"

/** Cuerpo de toda respuesta de error del backend. */
export interface ApiErrorBody {
  code: string
  message: string
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null) return false
  const { code, message } = value as Record<string, unknown>
  return typeof code === "string" && typeof message === "string"
}

/**
 * Error que entrega el cliente de API. `message` siempre se puede mostrar
 * al usuario; `code` sirve para decidir qué hacer (ej. "DUPLICATE_NAME").
 */
export class ApiRequestError extends Error {
  readonly code: string
  /** Código HTTP, o null si no hubo respuesta (sin conexión). */
  readonly status: number | null

  constructor(message: string, code: string, status: number | null) {
    super(message)
    this.name = "ApiRequestError"
    this.code = code
    this.status = status
  }
}

export function toApiRequestError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) return error

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null
    const data: unknown = error.response?.data

    if (isApiErrorBody(data)) {
      return new ApiRequestError(data.message, data.code, status)
    }
    if (status === null) {
      return new ApiRequestError(
        "No se pudo conectar con el servidor. Revisa tu conexión.",
        "NETWORK_ERROR",
        null,
      )
    }
    return new ApiRequestError(
      "Ocurrió un error inesperado. Inténtalo de nuevo.",
      "UNKNOWN_ERROR",
      status,
    )
  }

  return new ApiRequestError(
    "Ocurrió un error inesperado. Inténtalo de nuevo.",
    "UNKNOWN_ERROR",
    null,
  )
}
