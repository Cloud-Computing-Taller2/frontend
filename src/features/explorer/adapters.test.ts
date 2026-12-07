import { describe, expect, it } from "vite-plus/test"

import {
  fromFileView,
  fromFolderContents,
  fromFolderView,
  fromRootFolders,
  isApiError,
  ROOT_FOLDER,
} from "./adapters"

import type { ApiFileView, ApiFolderContents, ApiFolderView } from "./types"

const folderView = (id: string, name: string): ApiFolderView => ({
  id,
  name,
  parentId: "3",
  ownerId: "42",
  createdAt: "2026-12-07T14:00:00Z",
})

const fileView = (
  id: string,
  name: string,
  overrides: Partial<ApiFileView> = {},
): ApiFileView => ({
  id,
  name,
  folderId: "3",
  contentType: "application/pdf",
  sizeBytes: 204800,
  status: "ready",
  createdAt: "2026-12-07T14:05:00Z",
  ...overrides,
})

const contents: ApiFolderContents = {
  folder: {
    id: "3",
    name: "Contratos",
    parentId: "1",
    ownerId: "42",
    createdAt: "2026-12-01T10:00:00Z",
  },
  permission: "edit",
  folders: [folderView("7", "2026")],
  files: [fileView("1", "contrato-2026.pdf")],
}

describe("fromFolderView", () => {
  it("convierte una carpeta sin propietario ni compartido", () => {
    expect(fromFolderView(folderView("7", "2026"), "read")).toEqual({
      type: "folder",
      id: "7",
      name: "2026",
      permission: "read",
      createdAt: "2026-12-07T14:00:00Z",
    })
  })

  it("no expone ownerId", () => {
    expect(fromFolderView(folderView("7", "2026"), "owner")).not.toHaveProperty(
      "ownerId",
    )
  })
})

describe("fromFileView", () => {
  it("convierte un archivo con el permiso indicado", () => {
    expect(fromFileView(fileView("1", "a.pdf"), "owner")).toEqual({
      type: "file",
      id: "1",
      name: "a.pdf",
      contentType: "application/pdf",
      sizeBytes: 204800,
      status: "ready",
      permission: "owner",
      createdAt: "2026-12-07T14:05:00Z",
    })
  })

  it("convierte contentType null en cadena vacía", () => {
    const item = fromFileView(
      fileView("1", "a.png", { contentType: null }),
      "read",
    )
    expect(item.contentType).toBe("")
  })

  it("conserva el estado de subida", () => {
    const item = fromFileView(
      fileView("1", "a.pdf", { status: "uploading" }),
      "owner",
    )
    expect(item.status).toBe("uploading")
  })
})

describe("fromFolderContents", () => {
  const result = fromFolderContents(contents)

  it("arma la carpeta actual con el permiso de la respuesta", () => {
    expect(result.folder).toEqual({
      id: "3",
      name: "Contratos",
      parentId: "1",
      permission: "edit",
    })
  })

  it("une carpetas y archivos, carpetas primero", () => {
    expect(result.items.map((i) => `${i.type}-${i.id}`)).toEqual([
      "folder-7",
      "file-1",
    ])
  })

  it("aplica el permiso de la carpeta a cada elemento", () => {
    expect(result.items.every((i) => i.permission === "edit")).toBe(true)
  })

  it("una carpeta vacía produce items vacíos", () => {
    expect(
      fromFolderContents({ ...contents, folders: [], files: [] }).items,
    ).toEqual([])
  })
})

describe("fromRootFolders", () => {
  it('arma "Mi unidad" con id null y permiso owner', () => {
    const result = fromRootFolders([folderView("1", "Documentos")])
    expect(result.folder).toEqual(ROOT_FOLDER)
    expect(result.folder).toMatchObject({ id: null, name: "Mi unidad" })
  })

  it("todas las carpetas raíz quedan con permiso owner", () => {
    const result = fromRootFolders([
      folderView("1", "Documentos"),
      folderView("2", "Fotos"),
    ])
    expect(result.items).toHaveLength(2)
    expect(result.items.every((i) => i.type === "folder")).toBe(true)
    expect(result.items.every((i) => i.permission === "owner")).toBe(true)
  })

  it("sin carpetas raíz produce items vacíos", () => {
    expect(fromRootFolders([]).items).toEqual([])
  })
})

describe("isApiError", () => {
  it("reconoce { code, message }", () => {
    expect(
      isApiError({ code: "FOLDER_NOT_FOUND", message: "La carpeta no existe" }),
    ).toBe(true)
  })

  it.each([null, undefined, "error", 42, {}, { code: "X" }, { message: "x" }])(
    "rechaza %j",
    (value) => {
      expect(isApiError(value)).toBe(false)
    },
  )

  it("rechaza respuestas válidas de contenido", () => {
    expect(isApiError(contents)).toBe(false)
  })
})
