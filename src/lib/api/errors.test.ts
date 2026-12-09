import { AxiosError, AxiosHeaders } from "axios"
import { describe, expect, it } from "vite-plus/test"

import { ApiRequestError, isApiErrorBody, toApiRequestError } from "./errors"

import type { AxiosResponse, InternalAxiosRequestConfig } from "axios"

/** Error de axios con esa respuesta; sin status simula que no hubo respuesta. */
function axiosError(status?: number, data?: unknown): AxiosError {
  const config: InternalAxiosRequestConfig = { headers: new AxiosHeaders() }
  const response: AxiosResponse | undefined =
    status === undefined
      ? undefined
      : { status, statusText: "", data, headers: {}, config }
  return new AxiosError("fallo", undefined, config, undefined, response)
}

describe("isApiErrorBody", () => {
  it("acepta { code, message } con strings", () => {
    expect(isApiErrorBody({ code: "X", message: "Algo" })).toBe(true)
  })

  it.each([null, "texto", { code: "X" }, { code: 1, message: "Algo" }])(
    "rechaza %j",
    (value) => {
      expect(isApiErrorBody(value)).toBe(false)
    },
  )
})

describe("toApiRequestError", () => {
  it("usa el code y message que manda el backend", () => {
    const error = toApiRequestError(
      axiosError(409, { code: "DUPLICATE_NAME", message: "Ya existe" }),
    )
    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({
      code: "DUPLICATE_NAME",
      message: "Ya existe",
      status: 409,
    })
  })

  it("sin respuesta es NETWORK_ERROR con status null", () => {
    expect(toApiRequestError(axiosError())).toMatchObject({
      code: "NETWORK_ERROR",
      status: null,
    })
  })

  it.each([
    [400, "BAD_REQUEST"],
    [401, "UNAUTHENTICATED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
    [413, "PAYLOAD_TOO_LARGE"],
    [429, "TOO_MANY_REQUESTS"],
    [502, "SERVICE_UNAVAILABLE"],
    [503, "SERVICE_UNAVAILABLE"],
    [504, "GATEWAY_TIMEOUT"],
  ])("sin cuerpo del backend, el status %i es %s", (status, code) => {
    // Por ejemplo, una página HTML de error de NGINX.
    const error = toApiRequestError(axiosError(status, "<html>"))
    expect(error).toMatchObject({ code, status })
    expect(error.message).not.toBe("")
  })

  it("otro 5xx es SERVER_ERROR", () => {
    expect(toApiRequestError(axiosError(500, ""))).toMatchObject({
      code: "SERVER_ERROR",
      status: 500,
    })
  })

  it("otro 4xx es UNKNOWN_ERROR", () => {
    expect(toApiRequestError(axiosError(418, ""))).toMatchObject({
      code: "UNKNOWN_ERROR",
      status: 418,
    })
  })

  it("devuelve igual un ApiRequestError que ya venía convertido", () => {
    const original = new ApiRequestError("Ya existe", "DUPLICATE_NAME", 409)
    expect(toApiRequestError(original)).toBe(original)
  })

  it("un error que no es de axios es UNKNOWN_ERROR", () => {
    expect(toApiRequestError(new Error("x"))).toMatchObject({
      code: "UNKNOWN_ERROR",
      status: null,
    })
  })
})
