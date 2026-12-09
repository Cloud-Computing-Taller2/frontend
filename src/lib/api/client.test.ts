import { AxiosError } from "axios"
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { api, setUnauthorizedHandler } from "./client"
import { ApiRequestError } from "./errors"
import { tokenStorage } from "./token"

import type { AxiosAdapter, AxiosResponse } from "axios"

// El token se guarda en memoria en vez de localStorage (no existe en los tests).
vi.mock("./token", () => {
  let token: string | null = null
  return {
    tokenStorage: {
      get: vi.fn(() => token),
      set: vi.fn((value: string) => {
        token = value
      }),
      clear: vi.fn(() => {
        token = null
      }),
    },
  }
})

/** Reemplaza la red: responde con ese status y cuerpo sin hacer la petición. */
function respondWith(status: number, data: unknown = {}): AxiosAdapter {
  return (config) => {
    const response: AxiosResponse = {
      status,
      statusText: "",
      data,
      headers: {},
      config,
    }
    if (status >= 200 && status < 300) return Promise.resolve(response)
    return Promise.reject(
      new AxiosError("fallo", undefined, config, undefined, response),
    )
  }
}

beforeEach(() => {
  tokenStorage.clear()
  vi.clearAllMocks()
})

afterEach(() => {
  setUnauthorizedHandler(null)
})

describe("api: token", () => {
  it("manda el token guardado en Authorization", async () => {
    tokenStorage.set("abc123")
    const response = await api.get("/auth/me", { adapter: respondWith(200) })
    expect(response.config.headers.Authorization).toBe("Bearer abc123")
  })

  it("sin token no manda Authorization", async () => {
    const response = await api.get("/auth/me", { adapter: respondWith(200) })
    expect(response.config.headers.Authorization).toBeUndefined()
  })
})

describe("api: errores", () => {
  it("convierte el error en ApiRequestError", async () => {
    const request = api.get("/folders/9/contents", {
      adapter: respondWith(404, {
        code: "FOLDER_NOT_FOUND",
        message: "La carpeta no existe",
      }),
    })
    await expect(request).rejects.toBeInstanceOf(ApiRequestError)
    await expect(request).rejects.toMatchObject({
      code: "FOLDER_NOT_FOUND",
      status: 404,
    })
  })

  it("con 401 de sesión vencida borra el token y avisa", async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    tokenStorage.set("vencido")

    const request = api.get("/auth/me", {
      adapter: respondWith(401, {
        code: "UNAUTHENTICATED",
        message: "Debes iniciar sesión",
      }),
    })

    await expect(request).rejects.toMatchObject({ status: 401 })
    expect(tokenStorage.get()).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it("con 401 de contraseña mala NO cierra la sesión", async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    tokenStorage.set("abc123")

    const request = api.post("/auth/login", null, {
      adapter: respondWith(401, {
        code: "INVALID_CREDENTIALS",
        message: "Usuario o contraseña incorrectos",
      }),
    })

    await expect(request).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
    })
    expect(tokenStorage.get()).toBe("abc123")
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it("con otro error no cierra la sesión", async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    tokenStorage.set("abc123")

    const request = api.get("/folders/root", { adapter: respondWith(500) })

    await expect(request).rejects.toMatchObject({ code: "SERVER_ERROR" })
    expect(tokenStorage.get()).toBe("abc123")
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
