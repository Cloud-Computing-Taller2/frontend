import { describe, expect, it } from "vite-plus/test"

import { getFileKind, getFileKindFromFile } from "./file-kind"

import type { FileItem, FolderItem } from "../types"

const base = {
  id: "1",
  ownerName: "alice",
  permission: "owner",
  shared: false,
  createdAt: "2026-12-07T14:00:00Z",
} as const

function file(name: string, contentType: string): FileItem {
  return {
    ...base,
    type: "file",
    name,
    contentType,
    sizeBytes: 100,
    status: "ready",
  }
}

describe("getFileKind", () => {
  it("las carpetas son folder", () => {
    const folder: FolderItem = { ...base, type: "folder", name: "fotos.jpg" }
    expect(getFileKind(folder)).toBe("folder")
  })

  it("delega en el contentType y el nombre del archivo", () => {
    expect(getFileKind(file("contrato.pdf", "application/pdf"))).toBe("pdf")
  })
})

describe("getFileKindFromFile", () => {
  it.each([
    ["image/jpeg", "image"],
    ["image/svg+xml", "image"],
    ["audio/mpeg", "audio"],
    ["video/mp4", "video"],
    ["application/pdf", "pdf"],
    [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "document",
    ],
    ["application/msword", "document"],
    ["text/plain", "document"],
    [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "document",
    ],
    [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "spreadsheet",
    ],
    ["text/csv", "spreadsheet"],
    ["application/zip", "other"],
  ])("%s → %s", (contentType, expected) => {
    expect(getFileKindFromFile(contentType, "sin-extension")).toBe(expected)
  })

  it("ignora mayúsculas y parámetros del contentType", () => {
    expect(getFileKindFromFile("Text/CSV; charset=utf-8", "x")).toBe(
      "spreadsheet",
    )
  })

  it("usa la extensión si el contentType es genérico", () => {
    expect(getFileKindFromFile("application/octet-stream", "foto.PNG")).toBe(
      "image",
    )
    expect(getFileKindFromFile("", "planilla.xlsx")).toBe("spreadsheet")
  })

  it("el contentType tiene prioridad sobre la extensión", () => {
    expect(getFileKindFromFile("application/pdf", "raro.mp3")).toBe("pdf")
  })

  it("devuelve other si no reconoce nada", () => {
    expect(getFileKindFromFile("application/octet-stream", "datos.bin")).toBe(
      "other",
    )
    expect(getFileKindFromFile("", ".gitignore")).toBe("other")
    expect(getFileKindFromFile("", "LEEME")).toBe("other")
  })
})
