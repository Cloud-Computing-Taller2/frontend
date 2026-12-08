import type { ExplorerItem, FileItem, FileStatus } from "../types"

/** Estados de archivo que se muestran en la grilla. */
const VISIBLE_STATUSES = new Set<FileStatus>(["ready", "queued", "uploading"])

/** Archivos que todavía no terminan de subir y se muestran con indicador. */
const UPLOADING_STATUSES = new Set<FileStatus>(["queued", "uploading"])

/** Las carpetas siempre se ven; los archivos con error o cancelados, no. */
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
