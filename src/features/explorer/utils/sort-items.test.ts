import { describe, expect, it } from "vite-plus/test"

import { DEFAULT_SORT, nextSort, sortItems } from "./sort-items"

import type { ExplorerItem, FileItem, FolderItem } from "../types"

const base = {
  ownerName: "alice",
  permission: "owner",
  shared: false,
} as const

function folder(id: string, name: string, createdAt: string): FolderItem {
  return { ...base, type: "folder", id, name, createdAt }
}

function file(
  id: string,
  name: string,
  sizeBytes: number,
  createdAt: string,
): FileItem {
  return {
    ...base,
    type: "file",
    id,
    name,
    sizeBytes,
    createdAt,
    contentType: "application/pdf",
    status: "ready",
  }
}

const names = (items: ExplorerItem[]) => items.map((i) => i.name)

const items: ExplorerItem[] = [
  file("1", "beta.pdf", 300, "2026-12-03T00:00:00Z"),
  folder("1", "Zeta", "2026-12-01T00:00:00Z"),
  file("2", "Alfa.pdf", 100, "2026-12-05T00:00:00Z"),
  folder("2", "árbol", "2026-12-04T00:00:00Z"),
  file("3", "gamma.pdf", 200, "2026-12-01T00:00:00Z"),
]

describe("sortItems", () => {
  it("por nombre asc: carpetas primero, sin distinguir mayúsculas ni tildes", () => {
    expect(names(sortItems(items, { by: "name", dir: "asc" }))).toEqual([
      "árbol",
      "Zeta",
      "Alfa.pdf",
      "beta.pdf",
      "gamma.pdf",
    ])
  })

  it("por nombre desc: las carpetas siguen primero", () => {
    expect(names(sortItems(items, { by: "name", dir: "desc" }))).toEqual([
      "Zeta",
      "árbol",
      "gamma.pdf",
      "beta.pdf",
      "Alfa.pdf",
    ])
  })

  it("compara números dentro del nombre de forma natural", () => {
    const numbered = [
      file("1", "archivo10.pdf", 1, "2026-12-01T00:00:00Z"),
      file("2", "archivo2.pdf", 1, "2026-12-01T00:00:00Z"),
    ]
    expect(names(sortItems(numbered, DEFAULT_SORT))).toEqual([
      "archivo2.pdf",
      "archivo10.pdf",
    ])
  })

  it("por fecha desc: lo más nuevo primero", () => {
    expect(names(sortItems(items, { by: "date", dir: "desc" }))).toEqual([
      "árbol",
      "Zeta",
      "Alfa.pdf",
      "beta.pdf",
      "gamma.pdf",
    ])
  })

  it("por fecha asc: lo más antiguo primero", () => {
    expect(names(sortItems(items, { by: "date", dir: "asc" }))).toEqual([
      "Zeta",
      "árbol",
      "gamma.pdf",
      "beta.pdf",
      "Alfa.pdf",
    ])
  })

  it("por tamaño desc: archivos del más grande al más chico; carpetas por nombre", () => {
    expect(names(sortItems(items, { by: "size", dir: "desc" }))).toEqual([
      "árbol",
      "Zeta",
      "beta.pdf",
      "gamma.pdf",
      "Alfa.pdf",
    ])
  })

  it("por tamaño asc", () => {
    expect(names(sortItems(items, { by: "size", dir: "asc" }))).toEqual([
      "árbol",
      "Zeta",
      "Alfa.pdf",
      "gamma.pdf",
      "beta.pdf",
    ])
  })

  it("desempata por nombre cuando el criterio es igual", () => {
    const sameSize = [
      file("1", "c.pdf", 100, "2026-12-01T00:00:00Z"),
      file("2", "a.pdf", 100, "2026-12-01T00:00:00Z"),
      file("3", "b.pdf", 100, "2026-12-01T00:00:00Z"),
    ]
    expect(names(sortItems(sameSize, { by: "size", dir: "desc" }))).toEqual([
      "a.pdf",
      "b.pdf",
      "c.pdf",
    ])
  })

  it("las fechas inválidas quedan como las más antiguas", () => {
    const withInvalid = [
      file("1", "mala.pdf", 1, "no-es-fecha"),
      file("2", "buena.pdf", 1, "2026-12-01T00:00:00Z"),
    ]
    expect(names(sortItems(withInvalid, { by: "date", dir: "desc" }))).toEqual([
      "buena.pdf",
      "mala.pdf",
    ])
  })

  it("no modifica el arreglo original", () => {
    const copy = [...items]
    sortItems(items, { by: "size", dir: "asc" })
    expect(items).toEqual(copy)
  })
})

describe("nextSort", () => {
  it("invierte la dirección si el criterio ya estaba activo", () => {
    expect(nextSort({ by: "name", dir: "asc" }, "name")).toEqual({
      by: "name",
      dir: "desc",
    })
    expect(nextSort({ by: "size", dir: "desc" }, "size")).toEqual({
      by: "size",
      dir: "asc",
    })
  })

  it("usa la dirección inicial de cada criterio al cambiar", () => {
    expect(nextSort(DEFAULT_SORT, "date")).toEqual({ by: "date", dir: "desc" })
    expect(nextSort(DEFAULT_SORT, "size")).toEqual({ by: "size", dir: "desc" })
    expect(nextSort({ by: "date", dir: "desc" }, "name")).toEqual({
      by: "name",
      dir: "asc",
    })
  })
})
