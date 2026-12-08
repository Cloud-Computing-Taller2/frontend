import { ApiRequestError } from "@/lib/api"

import type { UploadApi } from "../upload-manager"
import type { UploadServerStatus, UploadView } from "../types"

/**
 * Solo para desarrollo: no se exporta en index.ts para que no llegue al
 * build de producción. Si E instala MSW, este archivo sobra.
 *
 * API simulada para ver el panel sin backend (página /pruebas-carga).
 * El envío avanza según el tamaño, luego pasa por queued → uploading →
 * ready. Un archivo con "error" en el nombre termina en error.
 */

interface FakeUpload {
  view: UploadView
  timers: ReturnType<typeof setTimeout>[]
}

const uploads = new Map<string, FakeUpload>()
let nextId = 1

/** Velocidad simulada de la red: 8 MB por segundo, mínimo 2 s. */
const BYTES_PER_SECOND = 8 * 1024 * 1024
const TICK_MS = 200

const QUEUED_MS = 2500
const UPLOADING_MS = 4000

function setStatus(id: string, status: UploadServerStatus) {
  const upload = uploads.get(id)
  if (upload && upload.view.status !== "cancelled") upload.view.status = status
}

export const fakeUploadApi: UploadApi = {
  uploadFile(folderId, file, { onProgress, signal } = {}) {
    return new Promise((resolve, reject) => {
      const duration = Math.max(2000, (file.size / BYTES_PER_SECOND) * 1000)
      const started = Date.now()

      const interval = setInterval(() => {
        const percent = Math.min(
          100,
          Math.round(((Date.now() - started) / duration) * 100),
        )
        onProgress?.(percent)
        if (percent < 100) return

        clearInterval(interval)
        const id = String(nextId++)
        const view: UploadView = {
          id,
          name: file.name,
          folderId,
          contentType: file.type || null,
          sizeBytes: file.size,
          status: "queued",
          createdAt: new Date().toISOString(),
        }
        const failing = file.name.toLowerCase().includes("error")
        uploads.set(id, {
          view,
          timers: [
            setTimeout(() => setStatus(id, "uploading"), QUEUED_MS),
            setTimeout(
              () => setStatus(id, failing ? "error" : "ready"),
              QUEUED_MS + UPLOADING_MS,
            ),
          ],
        })
        resolve({ ...view })
      }, TICK_MS)

      signal?.addEventListener("abort", () => {
        clearInterval(interval)
        // Misma forma que el error de axios al abortar.
        reject(
          Object.assign(new Error("canceled"), {
            __CANCEL__: true,
            name: "CanceledError",
          }),
        )
      })
    })
  },

  async getUploadStatus(id) {
    const upload = uploads.get(id)
    if (!upload) {
      throw new ApiRequestError("El archivo no existe", "FILE_NOT_FOUND", 404)
    }
    return { ...upload.view }
  },

  async cancelUpload(id) {
    const upload = uploads.get(id)
    if (!upload) {
      throw new ApiRequestError("El archivo no existe", "FILE_NOT_FOUND", 404)
    }
    if (upload.view.status === "ready") {
      throw new ApiRequestError(
        "La carga ya terminó",
        "UPLOAD_ALREADY_FINISHED",
        409,
      )
    }
    upload.timers.forEach(clearTimeout)
    upload.view.status = "cancelled"
    return { id, status: "cancelled" }
  },
}
