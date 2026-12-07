/**
 * Tipos del módulo explorador, en dos secciones:
 * 1. Tipos de la API: la forma exacta que envía el backend
 *    (backend/src/folders y backend/src/files). Si el backend cambia,
 *    se ajustan aquí y en adapters.ts.
 * 2. Modelo de la UI: lo que usan los componentes. adapters.ts convierte
 *    de la API a este modelo.
 */

// ─── Compartidos ────────────────────────────────────────────────────────

export type Permission = "owner" | "edit" | "read"

export type FileStatus =
  | "queued"
  | "uploading"
  | "ready"
  | "error"
  | "cancelled"

// ─── 1. Tipos de la API ─────────────────────────────────────────────────

/** Los ids vienen de BIGINT de Postgres, por eso son string. */
export interface ApiFolderView {
  id: string
  name: string
  parentId: string | null
  ownerId: string
  /** Fecha ISO 8601. */
  createdAt: string
}

export interface ApiFileView {
  id: string
  name: string
  folderId: string
  contentType: string | null
  sizeBytes: number
  status: FileStatus
  /** Fecha ISO 8601. */
  createdAt: string
}

/** GET /folders/:id/contents */
export interface ApiFolderContents {
  folder: ApiFolderView
  /** Permiso del usuario sobre la carpeta; aplica a todo su contenido. */
  permission: Permission
  folders: ApiFolderView[]
  files: ApiFileView[]
}

/** GET /folders → carpetas raíz del usuario (es owner de todas). */
export type ApiRootFolders = ApiFolderView[]

/** GET /files/:id/download */
export interface ApiDownload {
  url: string
  /** Segundos de validez de la URL. */
  expiresIn: number
  /** Fecha ISO 8601. */
  expiresAt: string
}

export type ApiErrorCode =
  | "FOLDER_NOT_FOUND"
  | "FILE_NOT_FOUND"
  | "DUPLICATE_NAME"
  | "INVALID_NAME"
  | "FORBIDDEN"
  | "FOLDER_TOO_DEEP"
  | "EXTENSION_CHANGE_NOT_ALLOWED"
  | "FILE_NOT_READY"
  | "INVALID_ID"

/** Cuerpo de las respuestas de error. message ya viene en español. */
export interface ApiError {
  code: ApiErrorCode
  message: string
}

// ─── 2. Modelo de la UI ─────────────────────────────────────────────────

/** La raíz ("Mi unidad") tiene id null. */
export type FolderId = string | null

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

/** Contenido de una carpeta ya adaptado para la UI. */
export interface FolderContents {
  folder: CurrentFolder
  items: ExplorerItem[]
}

/**
 * @deprecated Forma del contrato provisorio, con migas incluidas.
 * Se elimina cuando mock-data y ExplorerPage usen FolderContents.
 */
export interface FolderContentsResponse {
  folder: CurrentFolder
  /** Ancestros de la carpeta actual, desde "Mi unidad". No incluye la actual. */
  breadcrumbs: Breadcrumb[]
  items: ExplorerItem[]
}
