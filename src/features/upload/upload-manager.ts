import axios from "axios"

import { ApiRequestError } from "@/lib/api"

import * as realApi from "./api"
import { isFinalStatus } from "./types"
import type { UploadServerStatus, UploadStatus } from "./types"
import type { UploadItem, UploadsAction } from "./uploads-reducer"
import { validateFile } from "./utils/validation"

/** Cada cuánto se consulta GET /files/{id}/status. */
export const POLL_INTERVAL_MS = 2000
/** Fallas de red seguidas antes de dar la carga por perdida. */
const MAX_POLL_FAILURES = 3

/** Funciones de red que usa el manager; se pueden cambiar por una simulación. */
export interface UploadApi {
  uploadFile: typeof realApi.uploadFile
  getUploadStatus: typeof realApi.getUploadStatus
  cancelUpload: typeof realApi.cancelUpload
}

export interface UploadManagerOptions {
  dispatch: (action: UploadsAction) => void
  /** Se llama cuando una carga queda "ready", para refrescar la carpeta. */
  onReady: (folderId: string) => void
  pollIntervalMs?: number
  createId?: () => string
  /** Por defecto la API real; en la página de pruebas, la simulada. */
  api?: UploadApi
}

/** Lo que el manager necesita recordar de cada carga en curso. */
interface Entry {
  folderId: string
  status: UploadStatus
  fileId?: string
  controller?: AbortController
  timer?: ReturnType<typeof setTimeout>
  pollFailures: number
  /** El usuario pidió cancelar; ignora respuestas que lleguen después. */
  cancelRequested: boolean
}

export interface UploadManager {
  /** Valida y empieza a subir; los inválidos quedan como error en el panel. */
  addFiles: (files: Iterable<File>, folderId: string) => void
  cancel: (localId: string) => Promise<void>
  /** Corta todo (al desmontar la app). */
  dispose: () => void
}

function messageOf(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : "Ocurrió un error inesperado. Inténtalo de nuevo."
}

let counter = 0
const defaultId = () => `upload-${Date.now()}-${++counter}`

/**
 * Lógica de las cargas sin React: envío con progreso, consulta del estado
 * cada 2 s desde "queued" y cancelación según el estado en que esté.
 */
export function createUploadManager({
  dispatch,
  onReady,
  pollIntervalMs = POLL_INTERVAL_MS,
  createId = defaultId,
  api = realApi,
}: UploadManagerOptions): UploadManager {
  const { uploadFile, getUploadStatus, cancelUpload } = api
  const entries = new Map<string, Entry>()

  const setStatus = (localId: string, status: UploadServerStatus) => {
    const entry = entries.get(localId)
    if (!entry) return
    entry.status = status
    dispatch({ type: "status", localId, status })
    finishIfFinal(localId)
  }

  const finishIfFinal = (localId: string) => {
    const entry = entries.get(localId)
    if (!entry || !isFinalStatus(entry.status)) return
    if (entry.timer) clearTimeout(entry.timer)
    entries.delete(localId)
    if (entry.status === "ready") onReady(entry.folderId)
  }

  const schedulePoll = (localId: string) => {
    const entry = entries.get(localId)
    if (!entry) return
    entry.timer = setTimeout(() => void poll(localId), pollIntervalMs)
  }

  const poll = async (localId: string) => {
    const entry = entries.get(localId)
    if (!entry?.fileId || entry.cancelRequested) return
    try {
      const view = await getUploadStatus(entry.fileId)
      if (entry.cancelRequested) return
      entry.pollFailures = 0
      setStatus(localId, view.status)
      if (!isFinalStatus(view.status)) schedulePoll(localId)
    } catch (error) {
      if (entry.cancelRequested) return
      if (error instanceof ApiRequestError && error.status === 404) {
        entries.delete(localId)
        dispatch({
          type: "failed",
          localId,
          message: "La carga ya no existe en el servidor.",
        })
        return
      }
      entry.pollFailures++
      if (entry.pollFailures >= MAX_POLL_FAILURES) {
        entries.delete(localId)
        dispatch({ type: "failed", localId, message: messageOf(error) })
        return
      }
      schedulePoll(localId)
    }
  }

  const send = async (localId: string, file: File) => {
    const entry = entries.get(localId)
    if (!entry) return
    const controller = new AbortController()
    entry.controller = controller
    try {
      const view = await uploadFile(entry.folderId, file, {
        signal: controller.signal,
        onProgress: (progress) =>
          dispatch({ type: "progress", localId, progress }),
      })
      entry.controller = undefined
      entry.fileId = view.id
      entry.status = view.status
      dispatch({
        type: "accepted",
        localId,
        fileId: view.id,
        status: view.status,
      })
      if (entry.cancelRequested) {
        // Se pidió cancelar justo cuando llegó el 202: ahora sí hay id.
        entry.cancelRequested = false
        await cancel(localId)
        return
      }
      if (isFinalStatus(view.status)) finishIfFinal(localId)
      else schedulePoll(localId)
    } catch (error) {
      entries.delete(localId)
      if (axios.isCancel(error) || entry.cancelRequested) {
        // Conexión cortada: el backend borra el temporal y no crea la fila.
        dispatch({ type: "status", localId, status: "cancelled" })
        return
      }
      dispatch({ type: "failed", localId, message: messageOf(error) })
    }
  }

  const addFiles: UploadManager["addFiles"] = (files, folderId) => {
    const toSend: Array<[string, File]> = []
    const items: UploadItem[] = []

    for (const file of files) {
      const localId = createId()
      const check = validateFile(file)
      items.push({
        localId,
        name: file.name,
        sizeBytes: file.size,
        folderId,
        progress: 0,
        status: check.ok ? "sending" : "error",
        error: check.ok ? undefined : check.message,
      })
      if (check.ok) {
        entries.set(localId, {
          folderId,
          status: "sending",
          pollFailures: 0,
          cancelRequested: false,
        })
        toSend.push([localId, file])
      }
    }

    if (items.length === 0) return
    dispatch({ type: "added", items })
    for (const [localId, file] of toSend) void send(localId, file)
  }

  const cancel: UploadManager["cancel"] = async (localId) => {
    const entry = entries.get(localId)
    if (!entry || entry.cancelRequested) return

    // Mientras se envía no hay id: se corta la conexión.
    if (entry.status === "sending") {
      entry.cancelRequested = true
      entry.controller?.abort()
      return
    }
    if (!entry.fileId) return

    entry.cancelRequested = true
    if (entry.timer) clearTimeout(entry.timer)
    dispatch({ type: "cancelling", localId, cancelling: true })

    try {
      await cancelUpload(entry.fileId)
      entries.delete(localId)
      dispatch({ type: "status", localId, status: "cancelled" })
    } catch (error) {
      entry.cancelRequested = false
      if (
        error instanceof ApiRequestError &&
        error.code === "UPLOAD_ALREADY_FINISHED"
      ) {
        // Terminó antes de que llegara la cancelación.
        setStatus(localId, "ready")
        return
      }
      dispatch({ type: "actionFailed", localId, message: messageOf(error) })
      schedulePoll(localId)
    }
  }

  const dispose = () => {
    for (const entry of entries.values()) {
      if (entry.timer) clearTimeout(entry.timer)
      entry.cancelRequested = true
      entry.controller?.abort()
    }
    entries.clear()
  }

  return { addFiles, cancel, dispose }
}
