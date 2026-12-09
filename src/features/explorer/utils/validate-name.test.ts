import { describe, expect, it } from "vite-plus/test"

import {
  MAX_NAME_LENGTH,
  normalizeName,
  validateFileRename,
  validateName,
} from "./validate-name"

describe("validateName", () => {
  it.each(["Fotos", "informe final.pdf", "  con espacios  ", "año 2026", "a"])(
    "acepta %j",
    (name) => {
      expect(validateName(name)).toBeNull()
    },
  )

  it.each(["", "   ", "\t"])("rechaza un nombre vacío: %j", (name) => {
    expect(validateName(name)).toBe("Escribe un nombre.")
  })

  it.each([".", "..", " .. "])("rechaza %j", (name) => {
    expect(validateName(name)).toBe("El nombre no puede ser «.» ni «..».")
  })

  it("acepta nombres que solo empiezan con punto", () => {
    expect(validateName(".oculto")).toBeNull()
    expect(validateName("...")).toBeNull()
  })

  it(`acepta hasta ${MAX_NAME_LENGTH} caracteres y rechaza más`, () => {
    expect(validateName("a".repeat(MAX_NAME_LENGTH))).toBeNull()
    expect(validateName("a".repeat(MAX_NAME_LENGTH + 1))).toMatch(/255/)
  })

  it("cuenta el largo sin los espacios de los extremos", () => {
    expect(validateName(`  ${"a".repeat(MAX_NAME_LENGTH)}  `)).toBeNull()
  })

  it.each(["a/b", "a\\b", "/", "\\"])("rechaza barras: %j", (name) => {
    expect(validateName(name)).toBe("El nombre no puede contener «/» ni «\\».")
  })

  it.each(["a\u0000b", "a\nb", "a\tb", "a\u001fb", "a\u007fb"])(
    "rechaza caracteres de control: %j",
    (name) => {
      expect(validateName(name)).toBe(
        "El nombre contiene caracteres no permitidos.",
      )
    },
  )
})

describe("normalizeName", () => {
  it("quita los espacios de los extremos", () => {
    expect(normalizeName("  Fotos ")).toBe("Fotos")
  })

  it("une las dos formas de escribir una tilde (NFC)", () => {
    const decomposed = "Cafe\u0301"
    expect(decomposed).not.toBe("Café")
    expect(normalizeName(decomposed)).toBe("Café")
  })

  it("no cambia mayúsculas ni minúsculas", () => {
    expect(normalizeName("Fotos")).not.toBe(normalizeName("fotos"))
  })
})

describe("validateFileRename", () => {
  const JPEG = "image/jpeg"

  it.each([
    ["foto.JPG", JPEG, "foto.jpg"],
    ["foto.jpg", JPEG, "foto.jpeg"],
    ["foto.jpg", JPEG, "otra.JPEG"],
    ["foto.jpg", JPEG, "  nuevo nombre.jpg  "],
    ["informe.pdf", "application/pdf", "informe final.pdf"],
  ])("%s → %s: se acepta", (current, type, next) => {
    expect(validateFileRename(current, type, next)).toBeNull()
  })

  it("sin contentType (null o vacío) usa el tipo de la extensión actual", () => {
    expect(validateFileRename("esquema.png", null, "plano.png")).toBeNull()
    expect(validateFileRename("esquema.png", "", "plano.PNG")).toBeNull()
    expect(validateFileRename("esquema.png", null, "plano.jpg")).not.toBeNull()
  })

  it("rechaza cambiar de tipo", () => {
    expect(validateFileRename("foto.jpg", JPEG, "foto.png")).toBe(
      "No se puede cambiar el tipo del archivo. Usa una extensión del mismo tipo, como «.jpg».",
    )
  })

  it.each(["foto", "foto.", ".jpg", "."])(
    "rechaza quitar la extensión: %j",
    (next) => {
      expect(validateFileRename("foto.jpg", JPEG, next)).toBe(
        "El nombre debe terminar con la extensión del archivo. Usa una extensión del mismo tipo, como «.jpg».",
      )
    },
  )

  it("rechaza una extensión no permitida", () => {
    expect(validateFileRename("foto.jpg", JPEG, "foto.svg")).toBe(
      "La extensión «.svg» no está permitida. Usa una extensión del mismo tipo, como «.jpg».",
    )
  })

  it("usa solo lo que va después del último punto", () => {
    expect(validateFileRename("foto.jpg", JPEG, "foto.png.jpg")).toBeNull()
    expect(validateFileRename("foto.jpg", JPEG, "foto.jpg.png")).toBe(
      "No se puede cambiar el tipo del archivo. Usa una extensión del mismo tipo, como «.jpg».",
    )
  })

  it("no acepta propiedades de Object como extensión", () => {
    expect(validateFileRename("foto.jpg", JPEG, "foto.__proto__")).toBe(
      "La extensión «.__proto__» no está permitida. Usa una extensión del mismo tipo, como «.jpg».",
    )
    expect(validateFileRename("foto.jpg", JPEG, "foto.constructor")).toBe(
      "La extensión «.constructor» no está permitida. Usa una extensión del mismo tipo, como «.jpg».",
    )
  })

  it("el contentType manda sobre la extensión actual", () => {
    // Un .jpg que en realidad se guardó como PNG solo puede usar .png.
    expect(validateFileRename("foto.jpg", "image/png", "foto.png")).toBeNull()
    expect(
      validateFileRename("foto.jpg", "image/png", "foto.jpg"),
    ).not.toBeNull()
  })
})
