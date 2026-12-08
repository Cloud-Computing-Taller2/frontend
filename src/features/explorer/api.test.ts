import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { api, ApiRequestError } from "@/lib/api"

import {
  createFolder,
  deleteFile,
  deleteFolder,
  getDownloadUrl,
  getFolderContents,
  getRoot,
  renameFile,
  renameFolder,
} from "./api"
import type {
  ApiDownload,
  ApiFileRecord,
  ApiFolderContents,
  ApiFolderRecord,
} from "./types"

vi.mock("@/lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/api")>()
  return {
    ApiRequestError: original.ApiRequestError,
    api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  }
})

const folderRecord: ApiFolderRecord = {
  id: "7",
  name: "Fotos",
  parentId: "1",
  ownerId: "10",
  isRoot: false,
  createdAt: "2026-12-08T17:00:00.000Z",
}

const fileRecord: ApiFileRecord = {
  id: "42",
  name: "informe.pdf",
  folderId: "7",
  contentType: "application/pdf",
  sizeBytes: 2048,
  status: "ready",
  createdAt: "2026-12-08T17:00:00.000Z",
}

const contents: ApiFolderContents = {
  folder: {
    ...folderRecord,
    owner: { id: "10", username: "alice" },
    shared: false,
  },
  ancestors: [],
  permission: "owner",
  folders: [],
  files: [],
}

const download: ApiDownload = {
  url: "https://storage.example/informe.pdf?firma=abc",
  expiresIn: 300,
  expiresAt: "2026-12-08T17:05:00.000Z",
}

const apiError = new ApiRequestError("No encontrado.", "FOLDER_NOT_FOUND", 404)

beforeEach(() => vi.clearAllMocks())

describe("consultas", () => {
  it("getRoot hace GET /folders/root y devuelve el cuerpo", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: contents })

    await expect(getRoot()).resolves.toEqual(contents)
    expect(api.get).toHaveBeenCalledWith("/folders/root")
  })

  it("getFolderContents hace GET /folders/:id/contents", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: contents })

    await expect(getFolderContents("7")).resolves.toEqual(contents)
    expect(api.get).toHaveBeenCalledWith("/folders/7/contents")
  })

  it("getDownloadUrl hace GET /files/:id/download", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: download })

    await expect(getDownloadUrl("42")).resolves.toEqual(download)
    expect(api.get).toHaveBeenCalledWith("/files/42/download")
  })

  it("codifica el id en la ruta", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: contents })

    await getFolderContents("a/b")
    expect(api.get).toHaveBeenCalledWith("/folders/a%2Fb/contents")
  })
})

describe("mutaciones", () => {
  it("createFolder hace POST /folders con name y parentId", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: folderRecord })

    await expect(createFolder("Fotos", "1")).resolves.toEqual(folderRecord)
    expect(api.post).toHaveBeenCalledWith("/folders", {
      name: "Fotos",
      parentId: "1",
    })
  })

  it("renameFolder hace PATCH /folders/:id con name", async () => {
    vi.mocked(api.patch).mockResolvedValue({ data: folderRecord })

    await expect(renameFolder("7", "Fotos")).resolves.toEqual(folderRecord)
    expect(api.patch).toHaveBeenCalledWith("/folders/7", { name: "Fotos" })
  })

  it("renameFile hace PATCH /files/:id con name", async () => {
    vi.mocked(api.patch).mockResolvedValue({ data: fileRecord })

    await expect(renameFile("42", "informe.pdf")).resolves.toEqual(fileRecord)
    expect(api.patch).toHaveBeenCalledWith("/files/42", {
      name: "informe.pdf",
    })
  })

  it("deleteFolder hace DELETE /folders/:id y no devuelve nada", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: "", status: 204 })

    await expect(deleteFolder("7")).resolves.toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith("/folders/7")
  })

  it("deleteFile hace DELETE /files/:id y no devuelve nada", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: "", status: 204 })

    await expect(deleteFile("42")).resolves.toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith("/files/42")
  })
})

describe("errores", () => {
  const cases: [
    string,
    () => Promise<unknown>,
    "get" | "post" | "patch" | "delete",
  ][] = [
    ["getRoot", () => getRoot(), "get"],
    ["getFolderContents", () => getFolderContents("7"), "get"],
    ["getDownloadUrl", () => getDownloadUrl("42"), "get"],
    ["createFolder", () => createFolder("Fotos", "1"), "post"],
    ["renameFolder", () => renameFolder("7", "Fotos"), "patch"],
    ["renameFile", () => renameFile("42", "a.pdf"), "patch"],
    ["deleteFolder", () => deleteFolder("7"), "delete"],
    ["deleteFile", () => deleteFile("42"), "delete"],
  ]

  it.each(cases)(
    "%s propaga el ApiRequestError sin cambios",
    async (_name, call, method) => {
      vi.mocked(api[method]).mockRejectedValue(apiError)

      await expect(call()).rejects.toBe(apiError)
    },
  )
})
