import type { ExplorerItem, FileItem, FileStatus } from "../types"

/**
 * Estados de archivo que se muestran. Los "error" se muestran con una marca
 * para que el usuario pueda eliminarlos (si no, ocuparían el nombre sin poder
 * verse). Los "cancelled" se ocultan (el backend ya no los manda).
 */
const VISIBLE_STATUSES = new Set<FileStatus>([
  "ready",
  "queued",
  "uploading",
  "error",
])

/** Archivos que todavía no terminan de subir y se muestran con indicador. */
const UPLOADING_STATUSES = new Set<FileStatus>(["queued", "uploading"])

/** Las carpetas siempre se ven; los archivos cancelados, no. */
export function isVisibleItem(item: ExplorerItem): boolean {
  return item.type === "folder" || VISIBLE_STATUSES.has(item.status)
}

export function getVisibleItems(items: ExplorerItem[]): ExplorerItem[] {
  return items.filter(isVisibleItem)
}

/** true si es un archivo en cola o subiendo. */
export function isUploadingItem(
  item: ExplorerItem,
): item is FileItem & { status: "queued" | "uploading" } {
  return item.type === "file" && UPLOADING_STATUSES.has(item.status)
}

/** true si es un archivo cuya subida falló. */
export function isFailedItem(
  item: ExplorerItem,
): item is FileItem & { status: "error" } {
  return item.type === "file" && item.status === "error"
}

/** true si el archivo todavía no se puede abrir (subiendo, en cola o falló). */
export function isUnavailableItem(item: ExplorerItem): item is FileItem {
  return isUploadingItem(item) || isFailedItem(item)
}
