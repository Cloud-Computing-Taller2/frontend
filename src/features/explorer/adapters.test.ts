import { describe, expect, it } from "vite-plus/test"

import {
  buildNavigationPath,
  fromFileView,
  fromFolderContents,
  fromFolderView,
  isApiError,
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
      isRoot: false,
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
  const myRoot = { id: "100", name: "Mi unidad" }
  const docs = { id: "1", name: "Documentos" }

  it("owner: el primer ancestro (Mi unidad) navega a root, el resto a carpetas", () => {
    expect(
      buildNavigationPath({
        ...contents,
        permission: "owner",
        ancestors: [myRoot, docs],
      }),
    ).toEqual([
      { target: { kind: "root" }, name: "Mi unidad" },
      { target: { kind: "folder", id: "1" }, name: "Documentos" },
    ])
  })

  it("owner en primer nivel: solo Mi unidad", () => {
    expect(
      buildNavigationPath({
        ...contents,
        permission: "owner",
        ancestors: [myRoot],
      }),
    ).toEqual([ROOT_PATH_ITEM])
  })

  it('usa "Mi unidad" aunque el servidor mande otro nombre para la raíz', () => {
    expect(
      buildNavigationPath({
        ...contents,
        permission: "owner",
        ancestors: [{ id: "100", name: "My Drive" }, docs],
      })[0],
    ).toEqual(ROOT_PATH_ITEM)
  })

  it("owner: no antepone nada ni usa el id real de Mi unidad", () => {
    const path = buildNavigationPath({
      ...contents,
      permission: "owner",
      ancestors: [myRoot, docs],
    })
    expect(path).toHaveLength(2)
    expect(
      path.some((p) => p.target.kind === "folder" && p.target.id === "100"),
    ).toBe(false)
  })

  it.each(["edit", "read"] as const)(
    "%s: Compartido conmigo seguido de los ancestros",
    (permission) => {
      expect(
        buildNavigationPath({ ...contents, permission, ancestors: [docs] }),
      ).toEqual([
        { target: { kind: "shared" }, name: "Compartido conmigo" },
        { target: { kind: "folder", id: "1" }, name: "Documentos" },
      ])
    },
  )

  it("compartida sin ancestros (entrada directa): solo Compartido conmigo", () => {
    expect(
      buildNavigationPath({ ...contents, permission: "read", ancestors: [] }),
    ).toEqual([SHARED_PATH_ITEM])
  })

  it("Mi unidad (isRoot): ruta vacía", () => {
    expect(
      buildNavigationPath({
        ...contents,
        folder: { ...contents.folder, isRoot: true, parentId: null },
        permission: "owner",
        ancestors: [],
      }),
    ).toEqual([])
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

describe("fromFolderContents con Mi unidad", () => {
  const root = fromFolderContents({
    folder: folderView("100", "Mi unidad", { parentId: null, isRoot: true }),
    ancestors: [],
    permission: "owner",
    folders: [folderView("1", "Documentos", { parentId: "100" })],
    files: [fileView("10", "suelto.pdf", { folderId: "100" })],
  })

  it("adapta la raíz como una carpeta más, con su id real", () => {
    expect(root.folder).toEqual({
      id: "100",
      name: "Mi unidad",
      parentId: null,
      permission: "owner",
      isRoot: true,
    })
  })

  it("la ruta de navegación queda vacía", () => {
    expect(root.path).toEqual([])
  })

  it("incluye archivos sueltos junto a las carpetas", () => {
    expect(root.items.map((i) => `${i.type}-${i.id}`)).toEqual([
      "folder-1",
      "file-10",
    ])
  })

  it('muestra "Mi unidad" aunque el servidor mande otro nombre', () => {
    const renamed = fromFolderContents({
      folder: folderView("100", "My Drive", { parentId: null, isRoot: true }),
      ancestors: [],
      permission: "owner",
      folders: [],
      files: [],
    })
    expect(renamed.folder.name).toBe("Mi unidad")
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
