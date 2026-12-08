import { describe, expect, it } from "vite-plus/test"

import { MAX_NAME_LENGTH, normalizeName, validateName } from "./validate-name"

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
