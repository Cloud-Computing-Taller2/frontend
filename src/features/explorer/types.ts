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

/** OwnerRef del backend. */
export interface ApiOwnerRef {
  id: string
  username: string
}

/**
 * FolderItem del backend (src/folders/folders.service.ts). Aquí se llama
 * ApiFolderView para no confundirlo con FolderItem del modelo de la UI.
 * Los ids vienen de BIGINT de Postgres, por eso son string.
 */
export interface ApiFolderView {
  id: string
  name: string
  /** null si es raíz o si es lo más alto que le compartieron al usuario. */
  parentId: string | null
  ownerId: string
  /** Fecha ISO 8601. */
  createdAt: string
  owner: ApiOwnerRef
  /** true solo si tiene shares directos vigentes (no heredados). */
  shared: boolean
  /** true solo en la carpeta raíz "Mi unidad" de cada usuario. */
  isRoot: boolean
}

/** FileItem del backend. Su owner puede ser distinto al de la carpeta. */
export interface ApiFileView {
  id: string
  name: string
  folderId: string
  contentType: string | null
  sizeBytes: number
  status: FileStatus
  /** Fecha ISO 8601. */
  createdAt: string
  owner: ApiOwnerRef
  /** true solo si tiene shares directos vigentes (no heredados). */
  shared: boolean
}

export interface ApiAncestor {
  id: string
  name: string
}

/** GET /folders/:id/contents */
export interface ApiFolderContents {
  folder: ApiFolderView
  /**
   * Desde la carpeta visible más alta hasta la carpeta padre, sin incluir
   * la actual. Vacío si la carpeta es raíz o lo más alto compartido.
   */
  ancestors: ApiAncestor[]
  /** Permiso del usuario sobre la carpeta; aplica a todo su contenido. */
  permission: Permission
  folders: ApiFolderView[]
  files: ApiFileView[]
}

/**
 * FolderView del backend: lo que devuelven POST /folders y
 * PATCH /folders/:id. A diferencia de ApiFolderView, no trae owner ni
 * shared.
 */
export interface ApiFolderRecord {
  id: string
  name: string
  parentId: string | null
  ownerId: string
  isRoot: boolean
  /** Fecha ISO 8601. */
  createdAt: string
}

/**
 * FileView del backend: lo que devuelve PATCH /files/:id. A diferencia
 * de ApiFileView, no trae owner ni shared.
 */
export interface ApiFileRecord {
  id: string
  name: string
  folderId: string
  contentType: string | null
  sizeBytes: number
  status: FileStatus
  /** Fecha ISO 8601. */
  createdAt: string
}

/** GET /files/:id/download */
export interface ApiDownload {
  url: string
  /** Segundos de validez de la URL. */
  expiresIn: number
  /** Fecha ISO 8601. */
  expiresAt: string
}

/**
 * Códigos de error conocidos del backend. Los errores llegan como
 * ApiRequestError (de "@/lib/api"), cuyo code es string: compáralo con
 * estos valores.
 */
export type ApiErrorCode =
  /** 404: el usuario no tiene ningún acceso (no se revela que existe). */
  | "RESOURCE_NOT_FOUND"
  | "FOLDER_NOT_FOUND"
  | "FILE_NOT_FOUND"
  | "DUPLICATE_NAME"
  | "INVALID_NAME"
  /** 403: tiene acceso, pero no el nivel suficiente para la acción. */
  | "FORBIDDEN"
  /** 403: se intentó renombrar, eliminar o compartir "Mi unidad". */
  | "ROOT_FOLDER_LOCKED"
  | "FOLDER_TOO_DEEP"
  | "EXTENSION_CHANGE_NOT_ALLOWED"
  | "FILE_NOT_READY"
  | "INVALID_ID"

// ─── 2. Modelo de la UI ─────────────────────────────────────────────────

/** Carpeta cuyo contenido se está mostrando. */
export interface CurrentFolder {
  id: string
  name: string
  /** null si es "Mi unidad" o lo más alto que le compartieron al usuario. */
  parentId: string | null
  permission: Permission
  /** true si es "Mi unidad" (la raíz real del usuario). */
  isRoot: boolean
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

/**
 * Destino de navegación. "Compartido conmigo" no es una carpeta: es un
 * destino especial cuya pantalla es de otro módulo. Si "Mi unidad" pasa a
 * ser una carpeta real, dejaría de usarse { kind: "root" }.
 */
export type NavTarget =
  | { kind: "root" }
  | { kind: "shared" }
  | { kind: "folder"; id: string }

/** Un elemento de la ruta de navegación. */
export interface NavPathItem {
  target: NavTarget
  name: string
}

/** Contenido de una carpeta ya adaptado para la UI. */
export interface FolderContents {
  folder: CurrentFolder
  /**
   * Ruta de navegación hasta la carpeta padre, sin incluir la actual
   * (la UI la muestra al final). Vacía en "Mi unidad".
   */
  path: NavPathItem[]
  items: ExplorerItem[]
}
