import { describe, expect, it } from "vite-plus/test"

import { getItemActions } from "./item-actions"

import type { FileItem, FileStatus, FolderItem, Permission } from "../types"
import type { ItemAction } from "./item-actions"

const base = {
  id: "1",
  ownerName: "alice",
  createdAt: "2026-12-07T14:00:00Z",
} as const

const folder = (permission: Permission): FolderItem => ({
  ...base,
  type: "folder",
  name: "Docs",
  permission,
})

const file = (
  permission: Permission,
  status: FileStatus = "ready",
): FileItem => ({
  ...base,
  type: "file",
  name: "informe.pdf",
  permission,
  contentType: "application/pdf",
  sizeBytes: 100,
  status,
})

describe("getItemActions", () => {
  it.each<[Permission, ItemAction[]]>([
    ["owner", ["open", "download", "rename", "share", "delete"]],
    ["edit", ["open", "download", "rename", "delete"]],
    ["read", ["open", "download"]],
  ])("archivo listo con permiso %s", (permission, expected) => {
    expect(getItemActions(file(permission))).toEqual(expected)
  })

  it.each<[Permission, ItemAction[]]>([
    ["owner", ["open", "rename", "share", "delete"]],
    ["edit", ["open", "rename", "delete"]],
    ["read", ["open"]],
  ])("carpeta con permiso %s: nunca Descargar", (permission, expected) => {
    expect(getItemActions(folder(permission))).toEqual(expected)
  })

  it.each<FileStatus>(["uploading", "queued", "error"])(
    "archivo %s: solo Eliminar",
    (status) => {
      expect(getItemActions(file("owner", status))).toEqual(["delete"])
      expect(getItemActions(file("edit", status))).toEqual(["delete"])
    },
  )

  it("archivo no disponible y solo lectura: ninguna acción", () => {
    expect(getItemActions(file("read", "uploading"))).toEqual([])
    expect(getItemActions(file("read", "error"))).toEqual([])
  })

  it("enabled deja solo las acciones con callback, en el mismo orden", () => {
    const enabled = new Set<ItemAction>(["share", "open"])
    expect(getItemActions(file("owner"), enabled)).toEqual(["open", "share"])
  })

  it("enabled no agrega acciones no permitidas", () => {
    const enabled = new Set<ItemAction>(["share", "download"])
    expect(getItemActions(folder("edit"), enabled)).toEqual([])
  })
})
