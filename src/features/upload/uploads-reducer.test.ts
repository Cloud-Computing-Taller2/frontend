import { describe, expect, it } from "vite-plus/test"

import { countActive, uploadsReducer, type UploadItem } from "./uploads-reducer"

const item = (patch: Partial<UploadItem> = {}): UploadItem => ({
  localId: "a",
  name: "video.mp4",
  sizeBytes: 100,
  folderId: "7",
  status: "sending",
  progress: 0,
  ...patch,
})

describe("uploadsReducer", () => {
  it("agrega filas al final", () => {
    const state = uploadsReducer([item()], {
      type: "added",
      items: [item({ localId: "b" })],
    })
    expect(state.map((i) => i.localId)).toEqual(["a", "b"])
  })

  it("el progreso no retrocede", () => {
    let state = uploadsReducer([item()], {
      type: "progress",
      localId: "a",
      progress: 60,
    })
    state = uploadsReducer(state, {
      type: "progress",
      localId: "a",
      progress: 40,
    })
    expect(state[0]?.progress).toBe(60)
  })

  it("al aceptar guarda el id del backend y deja el progreso en 100", () => {
    const [row] = uploadsReducer([item({ progress: 90 })], {
      type: "accepted",
      localId: "a",
      fileId: "42",
      status: "queued",
    })
    expect(row).toMatchObject({ fileId: "42", status: "queued", progress: 100 })
  })

  it("un estado error del worker trae mensaje; los demás lo limpian", () => {
    let state = uploadsReducer([item({ error: "x" })], {
      type: "status",
      localId: "a",
      status: "uploading",
    })
    expect(state[0]?.error).toBeUndefined()
    state = uploadsReducer(state, {
      type: "status",
      localId: "a",
      status: "error",
    })
    expect(state[0]?.error).toBeTruthy()
  })

  it("failed marca error con el mensaje; actionFailed no cambia el estado", () => {
    const failed = uploadsReducer([item()], {
      type: "failed",
      localId: "a",
      message: "Sin conexión",
    })
    expect(failed[0]).toMatchObject({ status: "error", error: "Sin conexión" })

    const actionFailed = uploadsReducer(
      [item({ status: "uploading", cancelling: true })],
      { type: "actionFailed", localId: "a", message: "No se pudo cancelar" },
    )
    expect(actionFailed[0]).toMatchObject({
      status: "uploading",
      cancelling: false,
      error: "No se pudo cancelar",
    })
  })

  it("quita una fila o todas las terminadas", () => {
    const rows = [
      item({ localId: "a", status: "ready" }),
      item({ localId: "b", status: "uploading" }),
      item({ localId: "c", status: "cancelled" }),
      item({ localId: "d", status: "error" }),
    ]
    expect(
      uploadsReducer(rows, { type: "dismissed", localId: "b" }).map(
        (i) => i.localId,
      ),
    ).toEqual(["a", "c", "d"])
    expect(
      uploadsReducer(rows, { type: "clearedFinished" }).map((i) => i.localId),
    ).toEqual(["b"])
    expect(countActive(rows)).toBe(1)
  })
})
