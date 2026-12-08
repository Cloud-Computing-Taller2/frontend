import { describe, expect, it } from "vite-plus/test"

import {
  ACCEPT_ATTRIBUTE,
  extensionOf,
  MAX_UPLOAD_BYTES,
  validateFile,
} from "./validation"

const file = (name: string, size = 1024) => ({ name, size })

describe("extensionOf", () => {
  it("devuelve la extensión en minúsculas", () => {
    expect(extensionOf("foto.PNG")).toBe("png")
    expect(extensionOf("informe.final.pdf")).toBe("pdf")
  })

  it("devuelve null sin extensión, con punto al final o archivo oculto", () => {
    expect(extensionOf("README")).toBeNull()
    expect(extensionOf("archivo.")).toBeNull()
    expect(extensionOf(".env")).toBeNull()
  })
})

describe("validateFile", () => {
  it("acepta un archivo permitido dentro del límite", () => {
    expect(validateFile(file("video.mp4", 10 * 1024 * 1024))).toEqual({
      ok: true,
    })
  })

  it("acepta un archivo justo en el límite", () => {
    expect(validateFile(file("video.mp4", MAX_UPLOAD_BYTES)).ok).toBe(true)
  })

  it("rechaza un archivo sobre el límite", () => {
    const result = validateFile(file("video.mp4", MAX_UPLOAD_BYTES + 1))
    expect(result).toMatchObject({ ok: false, code: "FILE_TOO_LARGE" })
    expect(!result.ok && result.message).toBe(
      "El archivo supera el máximo de 50 MB",
    )
  })

  it("rechaza extensiones no permitidas o ausentes", () => {
    expect(validateFile(file("script.exe"))).toMatchObject({
      ok: false,
      code: "EXTENSION_NOT_ALLOWED",
    })
    expect(validateFile(file("sin-extension"))).toMatchObject({
      ok: false,
      code: "EXTENSION_NOT_ALLOWED",
    })
  })

  it("rechaza nombres vacíos o demasiado largos", () => {
    expect(validateFile(file("   "))).toMatchObject({ code: "INVALID_NAME" })
    expect(validateFile(file(`${"a".repeat(252)}.pdf`))).toMatchObject({
      code: "INVALID_NAME",
    })
  })

  it("revisa la extensión antes que el tamaño", () => {
    expect(validateFile(file("x.exe", MAX_UPLOAD_BYTES + 1))).toMatchObject({
      code: "EXTENSION_NOT_ALLOWED",
    })
  })
})

describe("ACCEPT_ATTRIBUTE", () => {
  it("lista las extensiones con punto para el input de archivos", () => {
    expect(ACCEPT_ATTRIBUTE.startsWith(".png,.jpg")).toBe(true)
    expect(ACCEPT_ATTRIBUTE).toContain(".md")
  })
})
