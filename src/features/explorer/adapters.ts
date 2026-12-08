/**
 * Adaptadores puros: convierten respuestas de la API al modelo de la UI.
 * Es el único lugar que conoce las dos formas.
 */
import type {
  ApiError,
  ApiFileView,
  ApiFolderContents,
  ApiFolderView,
  FileItem,
  FolderContents,
  FolderItem,
  NavPathItem,
  Permission,
} from "./types"

// ─── "Mi unidad" y "Compartido conmigo" ─────────────────────────────────
// "Mi unidad" es una carpeta real (isRoot) que llega con GET /folders/root
// y como primer elemento de ancestors en las carpetas propias. Aquí se
// decide cómo se muestra (siempre ROOT_FOLDER_NAME) y que navegar a ella
// use { kind: "root" } (la ruta oficial /drive, sin id), no su id.

export const ROOT_FOLDER_NAME = "Mi unidad"
export const SHARED_WITH_ME_NAME = "Compartido conmigo"

export const ROOT_PATH_ITEM: NavPathItem = {
  target: { kind: "root" },
  name: ROOT_FOLDER_NAME,
}

export const SHARED_PATH_ITEM: NavPathItem = {
  target: { kind: "shared" },
  name: SHARED_WITH_ME_NAME,
}

/**
 * Ruta de navegación de una carpeta, sin incluir la actual:
 * - Mi unidad (folder.isRoot) → []
 * - owner → los ancestors tal cual; el primero es Mi unidad y navega a
 *   { kind: "root" }
 * - edit o read → [Compartido conmigo, ...ancestors]
 */
export function buildNavigationPath(api: ApiFolderContents): NavPathItem[] {
  if (api.folder.isRoot) return []

  const toFolderItem = (a: { id: string; name: string }): NavPathItem => ({
    target: { kind: "folder", id: a.id },
    name: a.name,
  })

  if (api.permission === "owner") {
    const [root, ...rest] = api.ancestors
    return root ? [ROOT_PATH_ITEM, ...rest.map(toFolderItem)] : []
  }

  return [SHARED_PATH_ITEM, ...api.ancestors.map(toFolderItem)]
}

// ─── Carpetas y archivos ────────────────────────────────────────────────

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
 * GET /folders/:id/contents y GET /folders/root → modelo UI. "Mi unidad" se
 * adapta igual que cualquier carpeta. Une carpetas y archivos en items
 * (carpetas primero) y aplica el permiso de la carpeta a cada elemento.
 */
export function fromFolderContents(api: ApiFolderContents): FolderContents {
  const { folder, permission } = api

  return {
    folder: {
      id: folder.id,
      name: folder.isRoot ? ROOT_FOLDER_NAME : folder.name,
      parentId: folder.parentId,
      permission,
      isRoot: folder.isRoot,
    },
    path: buildNavigationPath(api),
    items: [
      ...api.folders.map((f) => fromFolderView(f, permission)),
      ...api.files.map((f) => fromFileView(f, permission)),
    ],
  }
}

/** true si el valor tiene la forma { code, message } de un error de la API. */
export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false
  const { code, message } = value as Record<string, unknown>
  return typeof code === "string" && typeof message === "string"
}
