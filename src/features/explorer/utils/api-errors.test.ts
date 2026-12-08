import { afterEach, describe, expect, it, vi } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import {
  GENERIC_ERROR_MESSAGE,
  getErrorCode,
  getErrorMessage,
  hasErrorCode,
} from "./api-errors"

const apiError = new ApiRequestError(
  "Ya existe una carpeta con ese nombre",
  "DUPLICATE_NAME",
  409,
)

describe("getErrorMessage", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const spyConsole = () =>
    vi.spyOn(console, "error").mockImplementation(() => undefined)

  it("usa el message de un ApiRequestError", () => {
    expect(getErrorMessage(apiError)).toBe(
      "Ya existe una carpeta con ese nombre",
    )
  })

  it("usa el message de un cuerpo { code, message }", () => {
    expect(
      getErrorMessage({ code: "FORBIDDEN", message: "No tienes permiso" }),
    ).toBe("No tienes permiso")
  })

  it.each([new Error("TypeError interno"), "texto", null, undefined, {}])(
    "usa el mensaje genérico para %j",
    (error) => {
      const consoleError = spyConsole()
      expect(getErrorMessage(error)).toBe(GENERIC_ERROR_MESSAGE)
      expect(consoleError).toHaveBeenCalledWith(
        "[explorer] Error inesperado:",
        error,
      )
    },
  )

  it("no escribe en la consola los errores de la API", () => {
    const consoleError = spyConsole()
    getErrorMessage(apiError)
    getErrorMessage({ code: "FORBIDDEN", message: "No tienes permiso" })
    expect(consoleError).not.toHaveBeenCalled()
  })
})

describe("getErrorCode / hasErrorCode", () => {
  it("lee el código de un ApiRequestError", () => {
    expect(getErrorCode(apiError)).toBe("DUPLICATE_NAME")
    expect(hasErrorCode(apiError, "DUPLICATE_NAME")).toBe(true)
    expect(hasErrorCode(apiError, "INVALID_NAME")).toBe(false)
  })

  it("lee el código de un cuerpo { code, message }", () => {
    expect(getErrorCode({ code: "INVALID_ID", message: "x" })).toBe(
      "INVALID_ID",
    )
  })

  it("devuelve null si el error no viene de la API", () => {
    expect(getErrorCode(new Error("x"))).toBeNull()
    expect(hasErrorCode(new Error("x"), "FORBIDDEN")).toBe(false)
  })
})
