import { describe, expect, it } from "vite-plus/test"

import {
  buildNavigationPath,
  fromFileView,
  fromFolderContents,
  fromFolderView,
  fromRootFolders,
  isApiError,
  ROOT_FOLDER,
  ROOT_PATH_ITEM,
  SHARED_PATH_ITEM,
} from "./adapters"

import type {
  ApiFileView,
  ApiFolderContents,
  ApiFolderView,
  ApiOwnerRef,
} from "./types"

const alice: ApiOwnerRef = { id: "42", username: "alice" }
const bob: ApiOwnerRef = { id: "43", username: "bob" }

const folderView = (
  id: string,
  name: string,
  overrides: Partial<ApiFolderView> = {},
): ApiFolderView => ({
  id,
  name,
  parentId: "3",
  ownerId: alice.id,
  createdAt: "2026-12-07T14:00:00Z",
  owner: alice,
  shared: false,
  isRoot: false,
  ...overrides,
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
  owner: alice,
  shared: false,
  ...overrides,
})

const contents: ApiFolderContents = {
  folder: {
    id: "3",
    name: "Contratos",
    parentId: "1",
    ownerId: alice.id,
    createdAt: "2026-12-01T10:00:00Z",
    owner: alice,
    shared: true,
    isRoot: false,
  },
  ancestors: [{ id: "1", name: "Documentos" }],
  permission: "edit",
  folders: [folderView("7", "2026")],
  files: [fileView("1", "contrato-2026.pdf")],
}

describe("fromFolderView", () => {
  it("convierte una carpeta con propietario y compartido", () => {
    expect(
      fromFolderView(folderView("7", "2026", { shared: true }), "read"),
    ).toEqual({
      type: "folder",
      id: "7",
      name: "2026",
      ownerName: "alice",
      permission: "read",
      shared: true,
      createdAt: "2026-12-07T14:00:00Z",
    })
  })

  it("no expone ownerId ni el objeto owner", () => {
    const item = fromFolderView(folderView("7", "2026"), "owner")
    expect(item).not.toHaveProperty("ownerId")
    expect(item).not.toHaveProperty("owner")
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
      ownerName: "alice",
      permission: "owner",
      shared: false,
      createdAt: "2026-12-07T14:05:00Z",
    })
  })

  it("usa el owner del archivo aunque sea distinto al de la carpeta", () => {
    const item = fromFileView(fileView("1", "a.pdf", { owner: bob }), "edit")
    expect(item.ownerName).toBe("bob")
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

  it("incluye la ruta de navegación según el permiso", () => {
    expect(result.path).toEqual([
      SHARED_PATH_ITEM,
      { target: { kind: "folder", id: "1" }, name: "Documentos" },
    ])
  })

  it("aplica el permiso de la carpeta a cada elemento", () => {
    expect(result.items.every((i) => i.permission === "edit")).toBe(true)
  })

  it("cada elemento conserva su propio owner y shared", () => {
    const mixed = fromFolderContents({
      ...contents,
      folders: [folderView("7", "2026", { shared: true })],
      files: [fileView("1", "de-bob.pdf", { owner: bob })],
    })
    expect(mixed.items.map((i) => [i.name, i.ownerName, i.shared])).toEqual([
      ["2026", "alice", true],
      ["de-bob.pdf", "bob", false],
    ])
  })

  it("una carpeta vacía produce items vacíos", () => {
    expect(
      fromFolderContents({ ...contents, folders: [], files: [] }).items,
    ).toEqual([])
  })
})

describe("buildNavigationPath", () => {
  const ancestors = [
    { id: "1", name: "Documentos" },
    { id: "3", name: "Contratos" },
  ]

  it("owner: Mi unidad seguido de los ancestros", () => {
    expect(
      buildNavigationPath({ ...contents, permission: "owner", ancestors }),
    ).toEqual([
      { target: { kind: "root" }, name: "Mi unidad" },
      { target: { kind: "folder", id: "1" }, name: "Documentos" },
      { target: { kind: "folder", id: "3" }, name: "Contratos" },
    ])
  })

  it.each(["edit", "read"] as const)(
    "%s: Compartido conmigo seguido de los ancestros",
    (permission) => {
      expect(
        buildNavigationPath({ ...contents, permission, ancestors }),
      ).toEqual([
        { target: { kind: "shared" }, name: "Compartido conmigo" },
        { target: { kind: "folder", id: "1" }, name: "Documentos" },
        { target: { kind: "folder", id: "3" }, name: "Contratos" },
      ])
    },
  )

  it("owner sin ancestros (carpeta raíz): solo Mi unidad", () => {
    expect(
      buildNavigationPath({ ...contents, permission: "owner", ancestors: [] }),
    ).toEqual([ROOT_PATH_ITEM])
  })

  it("compartida sin ancestros (entrada directa): solo Compartido conmigo", () => {
    expect(
      buildNavigationPath({ ...contents, permission: "read", ancestors: [] }),
    ).toEqual([SHARED_PATH_ITEM])
  })

  it("no incluye la carpeta actual", () => {
    const path = buildNavigationPath(contents)
    expect(
      path.some(
        (p) => p.target.kind === "folder" && p.target.id === contents.folder.id,
      ),
    ).toBe(false)
  })
})

describe("fromRootFolders", () => {
  it('arma "Mi unidad" con id null y permiso owner', () => {
    const result = fromRootFolders([folderView("1", "Documentos")])
    expect(result.folder).toEqual(ROOT_FOLDER)
    expect(result.path).toEqual([])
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
