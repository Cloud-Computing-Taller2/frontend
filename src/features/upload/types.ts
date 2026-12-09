/** Estados de files.status en el backend (src/uploads/upload-policy.ts). */
export type UploadServerStatus =
  | "queued"
  | "uploading"
  | "ready"
  | "cancelled"
  | "error"

/**
 * Estados de una carga en el panel. "pending" y "sending" existen solo en
 * el cliente: el archivo espera turno o viaja del navegador a la API, y
 * todavía no tiene id en el backend.
 */
export type UploadStatus = "pending" | "sending" | UploadServerStatus

/** Estados finales; los que recibe onUploadSettled. */
export type SettledStatus = "ready" | "cancelled" | "error"

/** Estados en los que la carga ya no cambia y se deja de consultar. */
export const FINAL_STATUSES: ReadonlySet<UploadStatus> = new Set<UploadStatus>([
  "ready",
  "cancelled",
  "error",
])

export function isFinalStatus(status: UploadStatus): boolean {
  return FINAL_STATUSES.has(status)
}

/** Respuesta de POST /files (202) y de GET /files/{id}/status. */
export interface UploadView {
  id: string
  name: string
  folderId: string
  contentType: string | null
  sizeBytes: number
  status: UploadServerStatus
  createdAt: string
}

/** Respuesta de DELETE /files/{id}/upload. */
export interface CancelUploadResponse {
  id: string
  status: "cancelled"
}
