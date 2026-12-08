import axios from "axios"

/** Cuerpo de toda respuesta de error */
export interface ApiErrorBody {
  code: string
  message: string
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null) return false
  const { code, message } = value as Record<string, unknown>
  return typeof code === "string" && typeof message === "string"
}

/** Mensajes para errores sin { code, message } (ej. respuestas de NGINX). */
const STATUS_ERRORS: Record<number, { code: string; message: string }> = {
  400: { code: "BAD_REQUEST", message: "La solicitud no es válida." },
  401: { code: "UNAUTHENTICATED", message: "Debes iniciar sesión." },
  403: { code: "FORBIDDEN", message: "No tienes permiso para hacer esto." },
  404: { code: "NOT_FOUND", message: "No se encontró lo que buscas." },
  413: {
    code: "PAYLOAD_TOO_LARGE",
    message: "El archivo es demasiado grande.",
  },
  429: {
    code: "TOO_MANY_REQUESTS",
    message: "Demasiadas solicitudes. Espera un momento.",
  },
  502: {
    code: "SERVICE_UNAVAILABLE",
    message: "El servidor no está disponible. Inténtalo más tarde.",
  },
  503: {
    code: "SERVICE_UNAVAILABLE",
    message: "El servidor no está disponible. Inténtalo más tarde.",
  },
  504: {
    code: "GATEWAY_TIMEOUT",
    message: "El servidor tardó demasiado en responder.",
  },
}

function fromStatus(status: number): ApiRequestError {
  const known = STATUS_ERRORS[status]
  if (known) return new ApiRequestError(known.message, known.code, status)
  if (status >= 500) {
    return new ApiRequestError(
      "Error del servidor. Inténtalo más tarde.",
      "SERVER_ERROR",
      status,
    )
  }
  return new ApiRequestError(
    "Ocurrió un error inesperado. Inténtalo de nuevo.",
    "UNKNOWN_ERROR",
    status,
  )
}

/**
 * Error que entrega el cliente de API. `message` siempre se puede mostrar
 * al usuario; `code` sirve para decidir qué hacer (ej:"DUPLICATE_NAME")
 */
export class ApiRequestError extends Error {
  readonly code: string
  /** Código HTTP, o null si no hubo respuesta (sin conexión) */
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
    return fromStatus(status)
  }

  return new ApiRequestError(
    "Ocurrió un error inesperado. Inténtalo de nuevo.",
    "UNKNOWN_ERROR",
    null,
  )
}
