import { QueryClient, QueryObserver } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import {
  deleteFile,
  deleteFolder,
  getFolderContents,
  getRoot,
  renameFile,
  renameFolder,
} from "./api"
import {
  deleteItem,
  explorerKeys,
  fetchFolderContents,
  folderContentsQueryOptions,
  MAX_CONTENTS_RETRIES,
  refreshExplorer,
  renameItem,
  shouldRetryContents,
} from "./queries"
import type {
  ApiFolderContents,
  FileItem,
  FolderContents,
  FolderItem,
} from "./types"

vi.mock("./api", () => ({
  getRoot: vi.fn(),
  getFolderContents: vi.fn(),
  renameFolder: vi.fn(),
  renameFile: vi.fn(),
  deleteFolder: vi.fn(),
  deleteFile: vi.fn(),
}))

const owner = { id: "10", username: "alice" }

function apiContents(id: string, name: string, isRoot: boolean) {
  return {
    folder: {
      id,
      name,
      parentId: isRoot ? null : "1",
      ownerId: "10",
      createdAt: "2026-12-01T10:00:00.000Z",
      owner,
      shared: false,
      isRoot,
    },
    ancestors: isRoot ? [] : [{ id: "1", name: "Mi unidad" }],
    permission: "owner",
    folders: [],
    files: [
      {
        id: "42",
        name: "informe.pdf",
        folderId: id,
        contentType: "application/pdf",
        sizeBytes: 2048,
        status: "ready",
        createdAt: "2026-12-02T10:00:00.000Z",
        owner,
        shared: false,
      },
    ],
  } satisfies ApiFolderContents
}

const folderItem: FolderItem = {
  type: "folder",
  id: "7",
  name: "Fotos",
  permission: "owner",
  createdAt: "2026-12-01T10:00:00.000Z",
}

const fileItem: FileItem = {
  type: "file",
  id: "42",
  name: "informe.pdf",
  permission: "owner",
  createdAt: "2026-12-02T10:00:00.000Z",
  contentType: "application/pdf",
  sizeBytes: 2048,
  status: "ready",
}

let queryClient: QueryClient

beforeEach(() => {
  vi.clearAllMocks()
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

afterEach(() => queryClient.clear())

describe("explorerKeys", () => {
  it("todas las claves de contenido empiezan con la clave base", () => {
    for (const key of [
      explorerKeys.contents({ kind: "root" }),
      explorerKeys.contents({ kind: "folder", id: "7" }),
    ]) {
      expect(key.slice(0, explorerKeys.all.length)).toEqual([
        ...explorerKeys.all,
      ])
    }
  })

  it("distingue la raíz de una carpeta y una carpeta de otra", () => {
    const root = explorerKeys.contents({ kind: "root" })
    const a = explorerKeys.contents({ kind: "folder", id: "7" })
    const b = explorerKeys.contents({ kind: "folder", id: "8" })

    expect(root).not.toEqual(a)
    expect(a).not.toEqual(b)
  })
})

describe("fetchFolderContents", () => {
  it("usa getRoot para «Mi unidad» y adapta la respuesta", async () => {
    vi.mocked(getRoot).mockResolvedValue(apiContents("1", "Mi unidad", true))

    const data = await fetchFolderContents({ kind: "root" })

    expect(getRoot).toHaveBeenCalledOnce()
    expect(getFolderContents).not.toHaveBeenCalled()
    expect(data.folder).toMatchObject({ id: "1", isRoot: true })
    expect(data.path).toEqual([])
    expect(data.items).toEqual([
      expect.objectContaining({ type: "file", id: "42", ownerName: "alice" }),
    ])
  })

  it("usa getFolderContents con el id para una carpeta", async () => {
    vi.mocked(getFolderContents).mockResolvedValue(
      apiContents("7", "Fotos", false),
    )

    const data = await fetchFolderContents({ kind: "folder", id: "7" })

    expect(getFolderContents).toHaveBeenCalledWith("7")
    expect(getRoot).not.toHaveBeenCalled()
    expect(data.folder).toMatchObject({ id: "7", name: "Fotos" })
    expect(data.path.length).toBeGreaterThan(0)
  })

  it("no consulta «Compartido conmigo»", async () => {
    await expect(fetchFolderContents({ kind: "shared" })).rejects.toThrow()
    expect(getRoot).not.toHaveBeenCalled()
    expect(getFolderContents).not.toHaveBeenCalled()
  })

  it("propaga el ApiRequestError", async () => {
    const error = new ApiRequestError("No existe.", "FOLDER_NOT_FOUND", 404)
    vi.mocked(getFolderContents).mockRejectedValue(error)

    await expect(fetchFolderContents({ kind: "folder", id: "9" })).rejects.toBe(
      error,
    )
  })
})

describe("folderContentsQueryOptions", () => {
  it("funciona con un QueryClient y guarda el resultado en su clave", async () => {
    vi.mocked(getRoot).mockResolvedValue(apiContents("1", "Mi unidad", true))
    const options = folderContentsQueryOptions({ kind: "root" })

    const data = await queryClient.fetchQuery(options)

    expect(
      queryClient.getQueryData(explorerKeys.contents({ kind: "root" })),
    ).toBe(data)
  })

  it("está activa en raíz y carpetas, y desactivada en «shared»", () => {
    expect(folderContentsQueryOptions({ kind: "root" }).enabled).toBe(true)
    expect(
      folderContentsQueryOptions({ kind: "folder", id: "7" }).enabled,
    ).toBe(true)
    expect(folderContentsQueryOptions({ kind: "shared" }).enabled).toBe(false)
  })
})

describe("shouldRetryContents", () => {
  const apiError = (status: number | null) =>
    new ApiRequestError("Error.", "X", status)

  it.each([null, 500, 502, 503])("reintenta con status %s", (status) => {
    expect(shouldRetryContents(0, apiError(status))).toBe(true)
    expect(shouldRetryContents(1, apiError(status))).toBe(true)
  })

  it("no reintenta más de MAX_CONTENTS_RETRIES veces", () => {
    expect(MAX_CONTENTS_RETRIES).toBe(2)
    expect(shouldRetryContents(2, apiError(null))).toBe(false)
    expect(shouldRetryContents(2, apiError(503))).toBe(false)
  })

  it.each([400, 401, 403, 404, 409])("nunca reintenta un %s", (status) => {
    expect(shouldRetryContents(0, apiError(status))).toBe(false)
  })

  it("no reintenta errores que no vienen de la API", () => {
    expect(shouldRetryContents(0, new TypeError("boom"))).toBe(false)
  })
})

describe("reintentos de la consulta de contenido", () => {
  const target = { kind: "folder", id: "7" } as const
  // Sin espera entre reintentos para que la prueba sea rápida.
  const fetchContents = () =>
    queryClient.fetchQuery({
      ...folderContentsQueryOptions(target),
      retryDelay: 0,
    })

  it("ante un 404 pide la carpeta una sola vez", async () => {
    const error = new ApiRequestError("No existe.", "FOLDER_NOT_FOUND", 404)
    vi.mocked(getFolderContents).mockRejectedValue(error)

    await expect(fetchContents()).rejects.toBe(error)
    expect(getFolderContents).toHaveBeenCalledTimes(1)
  })

  it("ante un 403 pide la carpeta una sola vez", async () => {
    const error = new ApiRequestError("Sin acceso.", "FORBIDDEN", 403)
    vi.mocked(getFolderContents).mockRejectedValue(error)

    await expect(fetchContents()).rejects.toBe(error)
    expect(getFolderContents).toHaveBeenCalledTimes(1)
  })

  it("sin conexión reintenta 2 veces (3 pedidos) y se rinde", async () => {
    const error = new ApiRequestError("Sin red.", "NETWORK_ERROR", null)
    vi.mocked(getFolderContents).mockRejectedValue(error)

    await expect(fetchContents()).rejects.toBe(error)
    expect(getFolderContents).toHaveBeenCalledTimes(3)
  })

  it("un 5xx pasajero se recupera con un reintento", async () => {
    vi.mocked(getFolderContents)
      .mockRejectedValueOnce(
        new ApiRequestError("Caído.", "UNKNOWN_ERROR", 503),
      )
      .mockResolvedValue(apiContents("7", "Fotos", false))

    const data = await fetchContents()

    expect(data.folder.id).toBe("7")
    expect(getFolderContents).toHaveBeenCalledTimes(2)
  })
})

describe("refreshExplorer", () => {
  const empty = {} as FolderContents

  it("invalida la raíz y todas las carpetas, pero no otras consultas", async () => {
    const rootKey = explorerKeys.contents({ kind: "root" })
    const folderKey = explorerKeys.contents({ kind: "folder", id: "7" })
    const otherKey = ["uploads", "list"]
    queryClient.setQueryData(rootKey, empty)
    queryClient.setQueryData(folderKey, empty)
    queryClient.setQueryData(otherKey, [])

    await refreshExplorer(queryClient)

    expect(queryClient.getQueryState(rootKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(folderKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(otherKey)?.isInvalidated).toBe(false)
  })

  it("termina cuando las consultas en pantalla ya tienen los datos nuevos", async () => {
    vi.mocked(getRoot).mockResolvedValue(apiContents("1", "Mi unidad", true))
    // Un observador suscrito es lo que hace useQuery con una pantalla montada.
    const observer = new QueryObserver(
      queryClient,
      folderContentsQueryOptions({ kind: "root" }),
    )
    const unsubscribe = observer.subscribe(() => {})
    await vi.waitFor(() =>
      expect(observer.getCurrentResult().isSuccess).toBe(true),
    )

    const updated = apiContents("1", "Mi unidad", true)
    updated.files = []
    vi.mocked(getRoot).mockResolvedValue(updated)

    await refreshExplorer(queryClient)

    expect(getRoot).toHaveBeenCalledTimes(2)
    expect(observer.getCurrentResult().data?.items).toEqual([])
    unsubscribe()
  })
})

describe("renameItem", () => {
  it("usa renameFolder para una carpeta", async () => {
    await renameItem(folderItem, "Vacaciones")

    expect(renameFolder).toHaveBeenCalledWith("7", "Vacaciones")
    expect(renameFile).not.toHaveBeenCalled()
  })

  it("usa renameFile para un archivo", async () => {
    await renameItem(fileItem, "final.pdf")

    expect(renameFile).toHaveBeenCalledWith("42", "final.pdf")
    expect(renameFolder).not.toHaveBeenCalled()
  })

  it("propaga el error", async () => {
    const error = new ApiRequestError("Ya existe.", "DUPLICATE_NAME", 409)
    vi.mocked(renameFile).mockRejectedValue(error)

    await expect(renameItem(fileItem, "a.pdf")).rejects.toBe(error)
  })
})

describe("deleteItem", () => {
  it("usa deleteFolder para una carpeta", async () => {
    await deleteItem(folderItem)

    expect(deleteFolder).toHaveBeenCalledWith("7")
    expect(deleteFile).not.toHaveBeenCalled()
  })

  it("usa deleteFile para un archivo", async () => {
    await deleteItem(fileItem)

    expect(deleteFile).toHaveBeenCalledWith("42")
    expect(deleteFolder).not.toHaveBeenCalled()
  })

  it("propaga el error", async () => {
    const error = new ApiRequestError("Sin permiso.", "FORBIDDEN", 403)
    vi.mocked(deleteFolder).mockRejectedValue(error)

    await expect(deleteItem(folderItem)).rejects.toBe(error)
  })
})
