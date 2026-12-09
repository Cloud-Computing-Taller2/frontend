import type { ExplorerItem } from "@/features/explorer"
import type { SharedWithMeItem } from "./api"

/** Convierte un elemento de GET /shared-with-me al modelo del explorador. */
export function toExplorerItem(item: SharedWithMeItem): ExplorerItem | null {
  const common = {
    ownerName: item.owner.username,
    permission: item.permission,
    // La fecha que se muestra es cuándo te lo compartieron.
    createdAt: item.sharedAt,
  }
  if (item.folder) {
    return {
      type: "folder",
      id: item.folder.id,
      name: item.folder.name,
      ...common,
    }
  }
  if (item.file) {
    return {
      type: "file",
      id: item.file.id,
      name: item.file.name,
      // Sin contentType, el explorador usa la extensión del nombre.
      contentType: item.file.contentType ?? "",
      sizeBytes: item.file.sizeBytes,
      status: item.file.status,
      ...common,
    }
  }
  return null
}
