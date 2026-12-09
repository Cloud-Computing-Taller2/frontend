import { describe, expect, it } from "vite-plus/test"

import { toExplorerItem } from "./adapters"

import type { SharedWithMeItem } from "./api"

const base = {
  shareId: "50",
  permission: "edit",
  sharedAt: "2026-12-09T12:00:00.000Z",
  owner: { id: "1", username: "alice" },
} as const

describe("toExplorerItem", () => {
  it("convierte una carpeta compartida", () => {
    const item: SharedWithMeItem = {
      ...base,
      resourceType: "folder",
      folder: { id: "7", name: "Fotos" },
    }
    expect(toExplorerItem(item)).toEqual({
      type: "folder",
      id: "7",
      name: "Fotos",
      ownerName: "alice",
      permission: "edit",
      createdAt: "2026-12-09T12:00:00.000Z",
    })
  })

  it("convierte un archivo compartido", () => {
    const item: SharedWithMeItem = {
      ...base,
      resourceType: "file",
      file: {
        id: "42",
        name: "informe.pdf",
        folderId: "7",
        sizeBytes: 2048,
        contentType: "application/pdf",
        status: "ready",
      },
    }
    expect(toExplorerItem(item)).toEqual({
      type: "file",
      id: "42",
      name: "informe.pdf",
      contentType: "application/pdf",
      sizeBytes: 2048,
      status: "ready",
      ownerName: "alice",
      permission: "edit",
      createdAt: "2026-12-09T12:00:00.000Z",
    })
  })

  it("sin contentType deja un texto vacío", () => {
    const item: SharedWithMeItem = {
      ...base,
      resourceType: "file",
      file: {
        id: "42",
        name: "notas",
        folderId: "7",
        sizeBytes: 10,
        contentType: null,
        status: "ready",
      },
    }
    expect(toExplorerItem(item)).toMatchObject({ contentType: "" })
  })

  it("si no trae carpeta ni archivo devuelve null", () => {
    const item: SharedWithMeItem = { ...base, resourceType: "file" }
    expect(toExplorerItem(item)).toBeNull()
  })
})
