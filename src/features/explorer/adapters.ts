/**
 * Adaptadores puros: convierten respuestas de la API al modelo de la UI.
 * Es el único lugar que conoce las dos formas.
 */
import type {
  ApiError,
  ApiFileView,
  ApiFolderContents,
  ApiFolderView,
  ApiRootFolders,
  CurrentFolder,
  FileItem,
  FolderContents,
  FolderItem,
  Permission,
} from "./types"

export const ROOT_FOLDER_NAME = "Mi unidad"

/** Carpeta raíz: no existe en la API; el usuario es owner. */
export const ROOT_FOLDER: CurrentFolder = {
  id: null,
  name: ROOT_FOLDER_NAME,
  parentId: null,
  permission: "owner",
}

export function fromFolderView(
  folder: ApiFolderView,
  permission: Permission,
): FolderItem {
  return {
    type: "folder",
    id: folder.id,
    name: folder.name,
    ownerName: folder.owner.username,
    permission,
    shared: folder.shared,
    createdAt: folder.createdAt,
  }
}

export function fromFileView(
  file: ApiFileView,
  permission: Permission,
): FileItem {
  return {
    type: "file",
    id: file.id,
    name: file.name,
    // Sin contentType, getFileKind usa la extensión del nombre.
    contentType: file.contentType ?? "",
    sizeBytes: file.sizeBytes,
    status: file.status,
    // Puede ser distinto al de la carpeta (archivo subido por un editor).
    ownerName: file.owner.username,
    permission,
    shared: file.shared,
    createdAt: file.createdAt,
  }
}

/**
 * GET /folders/:id/contents → modelo UI. Une carpetas y archivos en items
 * (carpetas primero) y aplica el permiso de la carpeta a cada elemento.
 */
export function fromFolderContents(api: ApiFolderContents): FolderContents {
  const { folder, permission } = api

  return {
    folder: {
      id: folder.id,
      name: folder.name,
      parentId: folder.parentId,
      permission,
    },
    items: [
      ...api.folders.map((f) => fromFolderView(f, permission)),
      ...api.files.map((f) => fromFileView(f, permission)),
    ],
  }
}

/** GET /folders → modelo UI de "Mi unidad" (sin archivos, permiso owner). */
export function fromRootFolders(api: ApiRootFolders): FolderContents {
  return {
    folder: ROOT_FOLDER,
    items: api.map((f) => fromFolderView(f, "owner")),
  }
}

/** true si el valor tiene la forma { code, message } de un error de la API. */
export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false
  const { code, message } = value as Record<string, unknown>
  return typeof code === "string" && typeof message === "string"
}
