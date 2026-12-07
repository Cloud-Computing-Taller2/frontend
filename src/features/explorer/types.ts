/**
 * Contrato PROVISORIO con el backend (GET /folders/{id}/contents).
 * Todavía no está confirmado: cualquier cambio de la API se ajusta aquí.
 */

/** Los ids vienen de BIGINT de Postgres, por eso son string. La raíz es null. */
export type FolderId = string | null

export type Permission = "owner" | "edit" | "read"

export type FileStatus =
  | "queued"
  | "uploading"
  | "ready"
  | "error"
  | "cancelled"

/** Carpeta cuyo contenido se está mostrando. */
export interface CurrentFolder {
  id: FolderId
  name: string
  parentId: FolderId
  permission: Permission
}

export interface Breadcrumb {
  id: FolderId
  name: string
}

interface BaseItem {
  id: string
  name: string
  /** Opcional: si no viene, la UI oculta la columna Propietario. */
  ownerName?: string
  permission: Permission
  /** Opcional: si no viene, no se muestra el ícono de compartido. */
  shared?: boolean
  /** Fecha ISO 8601, por ejemplo "2026-12-07T14:00:00Z". */
  createdAt: string
}

export interface FolderItem extends BaseItem {
  type: "folder"
}

export interface FileItem extends BaseItem {
  type: "file"
  contentType: string
  sizeBytes: number
  status: FileStatus
}

/**
 * Carpetas y archivos pueden compartir id (son tablas distintas),
 * así que para claves de React usa `${item.type}-${item.id}`.
 */
export type ExplorerItem = FolderItem | FileItem

export interface FolderContentsResponse {
  folder: CurrentFolder
  /** Ancestros de la carpeta actual, desde "Mi unidad". No incluye la actual. */
  breadcrumbs: Breadcrumb[]
  items: ExplorerItem[]
}
