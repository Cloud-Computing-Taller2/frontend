import { describe, expect, it } from "vite-plus/test"

import { extensionOf, mimeTypeFor } from "./mime-types"

describe("extensionOf", () => {
  it.each([
    ["foto.png", "png"],
    ["FOTO.JPG", "jpg"],
    ["archivo.tar.gz", "gz"],
    ["a.b", "b"],
  ])("%s → %s", (name, expected) => {
    expect(extensionOf(name)).toBe(expected)
  })

  it.each(["sin-extension", ".env", "nombre.", "", "."])(
    "%j no tiene extensión",
    (name) => {
      expect(extensionOf(name)).toBeNull()
    },
  )
})

describe("mimeTypeFor", () => {
  it.each([
    ["foto.png", "image/png"],
    ["foto.JPG", "image/jpeg"],
    ["foto.jpeg", "image/jpeg"],
    ["clip.webm", "video/webm"],
    ["nota.m4a", "audio/mp4"],
    ["notas.md", "text/markdown"],
    [
      "informe.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  ])("%s → %s", (name, expected) => {
    expect(mimeTypeFor(name)).toBe(expected)
  })

  it.each(["esquema.svg", "respaldo.zip", "sin-extension", ".png", "foto."])(
    "%j → null",
    (name) => {
      expect(mimeTypeFor(name)).toBeNull()
    },
  )

  it("no confunde propiedades de Object con extensiones", () => {
    expect(mimeTypeFor("a.constructor")).toBeNull()
    expect(mimeTypeFor("a.toString")).toBeNull()
    expect(mimeTypeFor("a.__proto__")).toBeNull()
  })
})
