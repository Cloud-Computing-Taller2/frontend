import { isFinalStatus } from "./types"
import type { UploadServerStatus, UploadStatus } from "./types"

/** Una fila del panel de cargas. */
export interface UploadItem {
  /** Id local, existe desde antes de que el backend asigne uno. */
  localId: string
  name: string
  sizeBytes: number
  folderId: string
  status: UploadStatus
  /** Porcentaje enviado del navegador a la API (0 a 100). */
  progress: number
  /** Id del backend; llega con la respuesta 202. */
  fileId?: string
  /** Mensaje para mostrar cuando status es "error" o falló una acción. */
  error?: string
  /** true mientras se espera la respuesta de DELETE /files/{id}/upload. */
  cancelling?: boolean
}

export type UploadsAction =
  | { type: "added"; items: UploadItem[] }
  | { type: "started"; localId: string }
  | { type: "progress"; localId: string; progress: number }
  | {
      type: "accepted"
      localId: string
      fileId: string
      status: UploadServerStatus
    }
  | { type: "status"; localId: string; status: UploadServerStatus }
  | { type: "cancelling"; localId: string; cancelling: boolean }
  | { type: "failed"; localId: string; message: string }
  | { type: "actionFailed"; localId: string; message: string }
  | { type: "dismissed"; localId: string }
  | { type: "clearedFinished" }

function update(
  items: UploadItem[],
  localId: string,
  patch: (item: UploadItem) => Partial<UploadItem>,
): UploadItem[] {
  return items.map((item) =>
    item.localId === localId ? { ...item, ...patch(item) } : item,
  )
}

export function uploadsReducer(
  items: UploadItem[],
  action: UploadsAction,
): UploadItem[] {
  switch (action.type) {
    case "added":
      return [...items, ...action.items]
    case "started":
      return update(items, action.localId, () => ({ status: "sending" }))
    case "progress":
      return update(items, action.localId, (item) => ({
        // El progreso nunca retrocede.
        progress: Math.max(item.progress, action.progress),
      }))
    case "accepted":
      return update(items, action.localId, () => ({
        fileId: action.fileId,
        status: action.status,
        progress: 100,
      }))
    case "status":
      return update(items, action.localId, () => ({
        status: action.status,
        cancelling: false,
        error:
          action.status === "error"
            ? "No se pudo guardar el archivo. Inténtalo de nuevo."
            : undefined,
      }))
    case "cancelling":
      return update(items, action.localId, () => ({
        cancelling: action.cancelling,
      }))
    case "failed":
      return update(items, action.localId, () => ({
        status: "error",
        cancelling: false,
        error: action.message,
      }))
    case "actionFailed":
      // La carga sigue su curso; solo se informa que la acción falló.
      return update(items, action.localId, () => ({
        cancelling: false,
        error: action.message,
      }))
    case "dismissed":
      return items.filter((item) => item.localId !== action.localId)
    case "clearedFinished":
      return items.filter((item) => !isFinalStatus(item.status))
  }
}

/** Cuenta las cargas que todavía no terminan. */
export function countActive(items: UploadItem[]): number {
  return items.filter((item) => !isFinalStatus(item.status)).length
}
