import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import { cancelUpload, getUploadStatus, uploadFile } from "./api"
import type { UploadServerStatus, UploadView } from "./types"
import { createUploadManager } from "./upload-manager"
import type { UploadsAction } from "./uploads-reducer"

vi.mock("./api", () => ({
  uploadFile: vi.fn(),
  getUploadStatus: vi.fn(),
  cancelUpload: vi.fn(),
}))

const view = (status: UploadServerStatus): UploadView => ({
  id: "42",
  name: "video.mp4",
  folderId: "7",
  contentType: "video/mp4",
  sizeBytes: 4,
  status,
  createdAt: "2026-12-08T17:00:00.000Z",
})

const file = (name = "video.mp4") => new File(["abcd"], name)

/** Error con la misma forma que entrega el cliente de API para un cancel. */
const canceledError = () =>
  Object.assign(new Error("canceled"), {
    __CANCEL__: true,
    name: "CanceledError",
  })

function setup() {
  const actions: UploadsAction[] = []
  const onReady = vi.fn()
  const manager = createUploadManager({
    dispatch: (action) => actions.push(action),
    onReady,
    pollIntervalMs: 2000,
    createId: () => "local-1",
  })
  const statuses = () =>
    actions.flatMap((a) =>
      a.type === "status" || a.type === "accepted" ? [a.status] : [],
    )
  return { actions, onReady, manager, statuses }
}

/** Deja correr las promesas pendientes. */
const flush = () => vi.advanceTimersByTimeAsync(0)

describe("createUploadManager", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  it("sube, consulta cada 2 s y avisa cuando queda listo", async () => {
    vi.mocked(uploadFile).mockImplementation(async (_folder, _file, opts) => {
      opts?.onProgress?.(50)
      opts?.onProgress?.(100)
      return view("queued")
    })
    vi.mocked(getUploadStatus)
      .mockResolvedValueOnce(view("uploading"))
      .mockResolvedValueOnce(view("ready"))
    const { manager, actions, onReady, statuses } = setup()

    manager.addFiles([file()], "7")
    await flush()
    expect(actions[0]).toMatchObject({
      type: "added",
      items: [{ status: "sending" }],
    })
    expect(
      actions.flatMap((a) => (a.type === "progress" ? [a.progress] : [])),
    ).toEqual([50, 100])
    expect(getUploadStatus).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(2000)

    expect(statuses()).toEqual(["queued", "uploading", "ready"])
    expect(onReady).toHaveBeenCalledWith("7")

    // Ya terminó: no se sigue consultando.
    await vi.advanceTimersByTimeAsync(10000)
    expect(getUploadStatus).toHaveBeenCalledTimes(2)
  })

  it("no envía archivos inválidos y los deja con su error", async () => {
    const { manager, actions } = setup()

    manager.addFiles([file("virus.exe")], "7")
    await flush()

    expect(uploadFile).not.toHaveBeenCalled()
    expect(actions).toEqual([
      {
        type: "added",
        items: [
          expect.objectContaining({
            status: "error",
            error: "No se permiten archivos .exe",
          }),
        ],
      },
    ])
  })

  it("si falla el envío marca error con el mensaje de la API", async () => {
    vi.mocked(uploadFile).mockRejectedValue(
      new ApiRequestError("Ya existe", "DUPLICATE_NAME", 409),
    )
    const { manager, actions } = setup()

    manager.addFiles([file()], "7")
    await flush()

    expect(actions.at(-1)).toEqual({
      type: "failed",
      localId: "local-1",
      message: "Ya existe",
    })
  })

  it("cancela mientras se envía cortando la conexión", async () => {
    let signal: AbortSignal | undefined
    vi.mocked(uploadFile).mockImplementation(
      (_folder, _file, opts) =>
        new Promise((_resolve, reject) => {
          signal = opts?.signal
          signal?.addEventListener("abort", () => reject(canceledError()))
        }),
    )
    const { manager, statuses } = setup()

    manager.addFiles([file()], "7")
    await flush()
    await manager.cancel("local-1")
    await flush()

    expect(signal?.aborted).toBe(true)
    expect(cancelUpload).not.toHaveBeenCalled()
    expect(statuses()).toEqual(["cancelled"])
  })

  it("cancela en cola con DELETE y deja de consultar", async () => {
    vi.mocked(uploadFile).mockResolvedValue(view("queued"))
    vi.mocked(cancelUpload).mockResolvedValue({ id: "42", status: "cancelled" })
    const { manager, statuses } = setup()

    manager.addFiles([file()], "7")
    await flush()
    await manager.cancel("local-1")
    await vi.advanceTimersByTimeAsync(10000)

    expect(cancelUpload).toHaveBeenCalledWith("42")
    // En queued el backend borra la fila: consultar daría 404.
    expect(getUploadStatus).not.toHaveBeenCalled()
    expect(statuses()).toEqual(["queued", "cancelled"])
  })

  it("si la carga terminó antes de cancelar, la da por lista", async () => {
    vi.mocked(uploadFile).mockResolvedValue(view("queued"))
    vi.mocked(getUploadStatus).mockResolvedValue(view("uploading"))
    vi.mocked(cancelUpload).mockRejectedValue(
      new ApiRequestError("Ya terminó", "UPLOAD_ALREADY_FINISHED", 409),
    )
    const { manager, statuses, onReady } = setup()

    manager.addFiles([file()], "7")
    await vi.advanceTimersByTimeAsync(2000)
    await manager.cancel("local-1")

    expect(statuses()).toEqual(["queued", "uploading", "ready"])
    expect(onReady).toHaveBeenCalledWith("7")
  })

  it("si cancelar falla por otra razón, informa y sigue consultando", async () => {
    vi.mocked(uploadFile).mockResolvedValue(view("queued"))
    vi.mocked(cancelUpload).mockRejectedValue(
      new ApiRequestError("Sin conexión", "NETWORK_ERROR", null),
    )
    vi.mocked(getUploadStatus).mockResolvedValue(view("ready"))
    const { manager, actions, onReady } = setup()

    manager.addFiles([file()], "7")
    await flush()
    await manager.cancel("local-1")
    expect(actions.at(-1)).toMatchObject({
      type: "actionFailed",
      message: "Sin conexión",
    })

    await vi.advanceTimersByTimeAsync(2000)
    expect(onReady).toHaveBeenCalledWith("7")
  })

  it("tras 3 fallas de red seguidas al consultar, marca error", async () => {
    vi.mocked(uploadFile).mockResolvedValue(view("queued"))
    vi.mocked(getUploadStatus).mockRejectedValue(
      new ApiRequestError("Sin conexión", "NETWORK_ERROR", null),
    )
    const { manager, actions } = setup()

    manager.addFiles([file()], "7")
    await vi.advanceTimersByTimeAsync(6000)
    await vi.advanceTimersByTimeAsync(10000)

    expect(getUploadStatus).toHaveBeenCalledTimes(3)
    expect(actions.at(-1)).toMatchObject({ type: "failed" })
  })

  it("dispose detiene las consultas", async () => {
    vi.mocked(uploadFile).mockResolvedValue(view("queued"))
    const { manager } = setup()

    manager.addFiles([file()], "7")
    await flush()
    manager.dispose()
    await vi.advanceTimersByTimeAsync(10000)

    expect(getUploadStatus).not.toHaveBeenCalled()
  })
})
