import { afterEach, describe, expect, it, vi } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import { getContentsErrorText, toExplorerStatus } from "./contents-state"
import { GENERIC_ERROR_MESSAGE } from "./api-errors"

describe("toExplorerStatus", () => {
  it("sin datos ni error está cargando", () => {
    expect(toExplorerStatus({ data: undefined, error: null })).toBe("loading")
  })

  it("con error y sin datos muestra el error", () => {
    expect(toExplorerStatus({ data: undefined, error: new Error("x") })).toBe(
      "error",
    )
  })

  it("con datos muestra el contenido, aunque un refresco haya fallado", () => {
    expect(toExplorerStatus({ data: {}, error: null })).toBe("success")
    expect(toExplorerStatus({ data: {}, error: new Error("x") })).toBe(
      "success",
    )
  })
})

describe("getContentsErrorText", () => {
  afterEach(() => vi.restoreAllMocks())

  const apiError = (code: string, status: number | null) =>
    new ApiRequestError(`Mensaje de ${code}.`, code, status)

  it.each([
    ["RESOURCE_NOT_FOUND", 404],
    ["FOLDER_NOT_FOUND", 404],
    ["INVALID_ID", 400],
  ])("%s → no encontramos la carpeta, sin reintentar", (code, status) => {
    expect(getContentsErrorText(apiError(code, status))).toEqual({
      title: "No encontramos esta carpeta",
      message: `Mensaje de ${code}.`,
      retryable: false,
    })
  })

  it("FORBIDDEN → sin acceso, sin reintentar", () => {
    expect(getContentsErrorText(apiError("FORBIDDEN", 403))).toEqual({
      title: "No tienes acceso a esta carpeta",
      message: "Mensaje de FORBIDDEN.",
      retryable: false,
    })
  })

  it("401 → sesión expirada, sin reintentar", () => {
    expect(getContentsErrorText(apiError("UNAUTHORIZED", 401))).toMatchObject({
      title: "Tu sesión expiró",
      retryable: false,
    })
  })

  it("NETWORK_ERROR → sin conexión, con reintentar", () => {
    expect(getContentsErrorText(apiError("NETWORK_ERROR", null))).toEqual({
      title: "Sin conexión con el servidor",
      message: "Mensaje de NETWORK_ERROR.",
      retryable: true,
    })
  })

  it("otro error de la API → título genérico con su mensaje", () => {
    expect(getContentsErrorText(apiError("UNKNOWN_ERROR", 500))).toEqual({
      title: "No se pudo cargar la carpeta",
      message: "Mensaje de UNKNOWN_ERROR.",
      retryable: true,
    })
  })

  it("un error que no es de la API usa el mensaje genérico", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})

    expect(getContentsErrorText(new TypeError("boom"))).toEqual({
      title: "No se pudo cargar la carpeta",
      message: GENERIC_ERROR_MESSAGE,
      retryable: true,
    })
  })
})
