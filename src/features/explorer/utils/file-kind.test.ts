import { describe, expect, it } from "vite-plus/test"

import { MIME_BY_EXTENSION } from "@/features/upload"

import {
  getFileKind,
  getFileKindFromFile,
  kindFromContentType,
} from "./file-kind"

import type { FileItem, FolderItem } from "../types"
import type { FileKind } from "./file-kind"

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

describe("tipo según la extensión (tabla MIME del backend)", () => {
  it.each<[string, FileKind]>([
    ["foto.png", "image"],
    ["foto.JPG", "image"],
    ["captura.raw", "image"],
    ["animación.gif", "image"],
    ["canción.mp3", "audio"],
    ["nota-de-voz.aac", "audio"],
    ["grabación.m4a", "audio"],
    ["clip.webm", "video"],
    ["película.mkv", "video"],
    ["contrato.pdf", "pdf"],
    ["informe.docx", "document"],
    ["acta.md", "document"],
    ["clase.pptx", "document"],
    ["texto.odt", "document"],
    ["presupuesto.xlsx", "spreadsheet"],
    ["gastos.csv", "spreadsheet"],
  ])("%s → %s", (name, expected) => {
    expect(getFileKindFromFile("", name)).toBe(expected)
    expect(getFileKindFromFile("application/octet-stream", name)).toBe(expected)
  })

  it("todos los MIME de la tabla tienen un tipo propio (ninguno es other)", () => {
    for (const [extension, type] of Object.entries(MIME_BY_EXTENSION)) {
      expect(kindFromContentType(type), extension).not.toBeNull()
    }
  })

  it("una extensión fuera de la tabla da other", () => {
    expect(getFileKindFromFile("", "dibujo.svg")).toBe("other")
    expect(getFileKindFromFile("", "foto.heic")).toBe("other")
    expect(getFileKindFromFile("", "respaldo.zip")).toBe("other")
  })

  it("usa solo lo que va después del último punto", () => {
    expect(getFileKindFromFile("", "respaldo.tar.mp3")).toBe("audio")
    expect(getFileKindFromFile("", "cancion.mp3.zip")).toBe("other")
  })

  it("no confunde propiedades de Object con extensiones", () => {
    expect(getFileKindFromFile("", "a.__proto__")).toBe("other")
    expect(getFileKindFromFile("", "a.constructor")).toBe("other")
  })
})
