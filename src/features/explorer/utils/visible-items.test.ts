import { describe, expect, it } from "vite-plus/test"

import {
  getVisibleItems,
  isFailedItem,
  isUnavailableItem,
  isUploadingItem,
  isVisibleItem,
} from "./visible-items"

import type { FileItem, FileStatus, FolderItem } from "../types"

const base = {
  ownerName: "alice",
  permission: "owner",
  shared: false,
  createdAt: "2026-12-07T14:00:00Z",
} as const

const folder: FolderItem = { ...base, type: "folder", id: "1", name: "Docs" }

function file(id: string, status: FileStatus): FileItem {
  return {
    ...base,
    type: "file",
    id,
    name: `${status}.pdf`,
    contentType: "application/pdf",
    sizeBytes: 100,
    status,
  }
}

describe("isVisibleItem", () => {
  it("muestra carpetas", () => {
    expect(isVisibleItem(folder)).toBe(true)
  })

  it.each<[FileStatus, boolean]>([
    ["ready", true],
    ["queued", true],
    ["uploading", true],
    ["error", true],
    ["cancelled", false],
  ])("archivo %s → %s", (status, expected) => {
    expect(isVisibleItem(file("1", status))).toBe(expected)
  })
})

describe("getVisibleItems", () => {
  it("quita solo los cancelled y mantiene el orden", () => {
    const items = [
      file("1", "error"),
      folder,
      file("2", "ready"),
      file("3", "cancelled"),
      file("4", "uploading"),
    ]
    expect(getVisibleItems(items).map((i) => `${i.type}-${i.id}`)).toEqual([
      "file-1",
      "folder-1",
      "file-2",
      "file-4",
    ])
  })

  it("no modifica el arreglo original", () => {
    const items = [file("1", "cancelled")]
    getVisibleItems(items)
    expect(items).toHaveLength(1)
  })
})

describe("isUploadingItem", () => {
  it("es true solo para archivos queued o uploading", () => {
    expect(isUploadingItem(file("1", "queued"))).toBe(true)
    expect(isUploadingItem(file("1", "uploading"))).toBe(true)
    expect(isUploadingItem(file("1", "ready"))).toBe(false)
    expect(isUploadingItem(file("1", "error"))).toBe(false)
    expect(isUploadingItem(folder)).toBe(false)
  })
})

describe("isFailedItem", () => {
  it("es true solo para archivos con status error", () => {
    expect(isFailedItem(file("1", "error"))).toBe(true)
    expect(isFailedItem(file("1", "ready"))).toBe(false)
    expect(isFailedItem(file("1", "uploading"))).toBe(false)
    expect(isFailedItem(folder)).toBe(false)
  })
})

describe("isUnavailableItem", () => {
  it.each<[FileStatus, boolean]>([
    ["ready", false],
    ["queued", true],
    ["uploading", true],
    ["error", true],
  ])("archivo %s → %s", (status, expected) => {
    expect(isUnavailableItem(file("1", status))).toBe(expected)
  })

  it("las carpetas siempre se pueden abrir", () => {
    expect(isUnavailableItem(folder)).toBe(false)
  })
})
