import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { api } from "@/lib/api"

import { cancelUpload, getUploadStatus, uploadFile } from "./api"

vi.mock("@/lib/api", () => ({
  api: { post: vi.fn(), get: vi.fn(), delete: vi.fn() },
}))

const view = {
  id: "42",
  name: "video.mp4",
  folderId: "7",
  contentType: "video/mp4",
  sizeBytes: 2048,
  status: "queued",
  createdAt: "2026-12-08T17:00:00.000Z",
}

describe("uploadFile", () => {
  beforeEach(() => vi.clearAllMocks())

  it("envía el archivo en el campo file con folderId y signal", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: view })
    const file = new File(["hola"], "video.mp4", { type: "video/mp4" })
    const controller = new AbortController()

    const result = await uploadFile("7", file, { signal: controller.signal })

    expect(result).toEqual(view)
    const [url, body, config] = vi.mocked(api.post).mock.calls[0] ?? []
    expect(url).toBe("/files")
    expect((body as FormData).get("file")).toBeInstanceOf(File)
    expect(config).toMatchObject({
      params: { folderId: "7" },
      signal: controller.signal,
    })
  })

  it("informa el progreso en porcentaje entero, como máximo 100", async () => {
    vi.mocked(api.post).mockImplementation(async (_url, _body, config) => {
      config?.onUploadProgress?.({ loaded: 1, total: 3 } as never)
      config?.onUploadProgress?.({ loaded: 5, total: 4 } as never)
      return { data: view }
    })
    const onProgress = vi.fn()

    await uploadFile("7", new File(["x"], "a.pdf"), { onProgress })

    expect(onProgress.mock.calls).toEqual([[33], [100]])
  })

  it("usa el tamaño del archivo si el evento no trae total", async () => {
    vi.mocked(api.post).mockImplementation(async (_url, _body, config) => {
      config?.onUploadProgress?.({ loaded: 2 } as never)
      return { data: view }
    })
    const onProgress = vi.fn()

    await uploadFile("7", new File(["abcd"], "a.pdf"), { onProgress })

    expect(onProgress).toHaveBeenCalledWith(50)
  })
})

describe("getUploadStatus y cancelUpload", () => {
  beforeEach(() => vi.clearAllMocks())

  it("consulta el estado de la carga", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: view })
    await expect(getUploadStatus("42")).resolves.toEqual(view)
    expect(api.get).toHaveBeenCalledWith("/files/42/status")
  })

  it("cancela la carga", async () => {
    vi.mocked(api.delete).mockResolvedValue({
      data: { id: "42", status: "cancelled" },
    })
    await expect(cancelUpload("42")).resolves.toEqual({
      id: "42",
      status: "cancelled",
    })
    expect(api.delete).toHaveBeenCalledWith("/files/42/upload")
  })
})
