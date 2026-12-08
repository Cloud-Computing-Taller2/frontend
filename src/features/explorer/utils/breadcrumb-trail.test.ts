import { describe, expect, it } from "vite-plus/test"

import {
  nextTrail,
  parseTrail,
  readTrail,
  ROOT_CRUMB,
  toBreadcrumbs,
  TRAIL_STORAGE_KEY,
  writeTrail,
} from "./breadcrumb-trail"

import type { Breadcrumb } from "../types"

const docs: Breadcrumb = { id: "1", name: "Documentos" }
const contratos: Breadcrumb = { id: "3", name: "Contratos" }
const y2026: Breadcrumb = { id: "7", name: "2026" }

const trail = [ROOT_CRUMB, docs, contratos]

describe("nextTrail", () => {
  it("la raíz reinicia el recorrido", () => {
    expect(
      nextTrail(trail, { id: null, name: "Mi unidad", parentId: null }),
    ).toEqual([ROOT_CRUMB])
  })

  it("agrega al entrar a una hija de la última carpeta", () => {
    expect(nextTrail(trail, { ...y2026, parentId: "3" })).toEqual([
      ROOT_CRUMB,
      docs,
      contratos,
      y2026,
    ])
  })

  it("entra desde la raíz a una carpeta raíz", () => {
    expect(nextTrail([ROOT_CRUMB], { ...docs, parentId: null })).toEqual([
      ROOT_CRUMB,
      docs,
    ])
  })

  it("recorta al volver a una carpeta del recorrido", () => {
    expect(nextTrail(trail, { ...docs, parentId: null })).toEqual([
      ROOT_CRUMB,
      docs,
    ])
  })

  it("recargar la carpeta actual deja el recorrido igual", () => {
    expect(nextTrail(trail, { ...contratos, parentId: "1" })).toEqual(trail)
  })

  it("actualiza el nombre si la carpeta fue renombrada", () => {
    expect(
      nextTrail(trail, { id: "3", name: "Contratos 2026", parentId: "1" }),
    ).toEqual([ROOT_CRUMB, docs, { id: "3", name: "Contratos 2026" }])
  })

  it("entrada directa sin recorrido: Mi unidad › carpeta", () => {
    expect(nextTrail([ROOT_CRUMB], { ...y2026, parentId: "3" })).toEqual([
      ROOT_CRUMB,
      y2026,
    ])
  })

  it("entrada directa a una carpeta ajena al recorrido", () => {
    expect(
      nextTrail(trail, { id: "9", name: "Borradores", parentId: "4" }),
    ).toEqual([ROOT_CRUMB, { id: "9", name: "Borradores" }])
  })

  it("parte desde [Mi unidad] si el recorrido no es válido", () => {
    expect(nextTrail([], { ...docs, parentId: null })).toEqual([
      ROOT_CRUMB,
      docs,
    ])
    expect(nextTrail([docs], { ...contratos, parentId: "1" })).toEqual([
      ROOT_CRUMB,
      contratos,
    ])
  })
})

describe("toBreadcrumbs", () => {
  it("devuelve los ancestros, sin la carpeta actual", () => {
    expect(toBreadcrumbs(trail)).toEqual([ROOT_CRUMB, docs])
    expect(toBreadcrumbs([ROOT_CRUMB])).toEqual([])
  })
})

describe("parseTrail", () => {
  it("lee un recorrido válido", () => {
    expect(parseTrail(JSON.stringify(trail))).toEqual(trail)
  })

  it.each([
    ["null (sin valor guardado)", null],
    ["JSON inválido", "{no es json"],
    ["no es arreglo", JSON.stringify({ id: null, name: "Mi unidad" })],
    ["arreglo vacío", "[]"],
    ["no empieza en la raíz", JSON.stringify([docs, contratos])],
    ["miga sin nombre", JSON.stringify([ROOT_CRUMB, { id: "1" }])],
    ["id numérico", JSON.stringify([ROOT_CRUMB, { id: 1, name: "x" }])],
    ["elemento null", JSON.stringify([ROOT_CRUMB, null])],
  ])("%s → [Mi unidad]", (_, raw) => {
    expect(parseTrail(raw)).toEqual([ROOT_CRUMB])
  })
})

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value
    },
  }
}

const throwingStorage = {
  getItem: () => {
    throw new Error("SecurityError")
  },
  setItem: () => {
    throw new Error("QuotaExceededError")
  },
}

describe("readTrail / writeTrail", () => {
  it("guarda y vuelve a leer el recorrido", () => {
    const storage = memoryStorage()
    writeTrail(trail, storage)
    expect(storage.data[TRAIL_STORAGE_KEY]).toBe(JSON.stringify(trail))
    expect(readTrail(storage)).toEqual(trail)
  })

  it("sin storage parte desde [Mi unidad] y no falla al guardar", () => {
    expect(readTrail(undefined)).toEqual([ROOT_CRUMB])
    expect(() => writeTrail(trail, undefined)).not.toThrow()
  })

  it("si el storage lanza error parte desde [Mi unidad] sin romper", () => {
    expect(readTrail(throwingStorage)).toEqual([ROOT_CRUMB])
    expect(() => writeTrail(trail, throwingStorage)).not.toThrow()
  })

  it("si el valor guardado está corrupto parte desde [Mi unidad]", () => {
    const storage = memoryStorage({ [TRAIL_STORAGE_KEY]: "corrupto" })
    expect(readTrail(storage)).toEqual([ROOT_CRUMB])
  })
})
