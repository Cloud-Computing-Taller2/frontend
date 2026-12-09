import { describe, expect, it } from "vite-plus/test"

import {
  ALLOWED_EXTENSIONS,
  extensionOf,
  MIME_BY_EXTENSION,
  mimeTypeFor,
} from "./mime-types"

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

describe("mimeTypeFor", () => {
  it.each([
    ["foto.JPG", "image/jpeg"],
    ["clip.mov", "video/quicktime"],
    ["tema.m4a", "audio/mp4"],
    ["notas.md", "text/markdown"],
    [
      "deck.pptx",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
  ])("%s → %s", (name, expected) => {
    expect(mimeTypeFor(name)).toBe(expected)
  })

  it("devuelve null si la extensión no está permitida o no existe", () => {
    expect(mimeTypeFor("virus.exe")).toBeNull()
    expect(mimeTypeFor("sin-extension")).toBeNull()
  })

  it("no confunde propiedades heredadas con extensiones", () => {
    expect(mimeTypeFor("x.constructor")).toBeNull()
    expect(mimeTypeFor("x.toString")).toBeNull()
  })
})

describe("ALLOWED_EXTENSIONS", () => {
  it("son exactamente las claves de la tabla de MIME (28)", () => {
    expect(ALLOWED_EXTENSIONS).toEqual(Object.keys(MIME_BY_EXTENSION))
    expect(ALLOWED_EXTENSIONS).toHaveLength(28)
  })
})
