import type { Permission } from "../types"

export type ExplorerAction =
  | "open"
  | "download"
  | "createFolder"
  | "rename"
  | "delete"
  | "share"

/**
 * Qué puede hacer cada permiso:
 * - owner: todo.
 * - edit: todo menos compartir.
 * - read: solo abrir y descargar.
 *
 * PENDIENTE (etapa 2): en "Mi unidad" (CurrentFolder.isRoot) la carpeta
 * actual no se puede renombrar, eliminar ni compartir, aunque el permiso
 * sea owner; el backend responde 403 ROOT_FOLDER_LOCKED. Sí se puede crear
 * carpetas y actuar sobre los elementos que contiene. Hay que considerarlo
 * al mostrar u ocultar esas acciones para la carpeta actual.
 */
const ALLOWED_ACTIONS: Record<Permission, ReadonlySet<ExplorerAction>> = {
  owner: new Set<ExplorerAction>([
    "open",
    "download",
    "createFolder",
    "rename",
    "delete",
    "share",
  ]),
  edit: new Set<ExplorerAction>([
    "open",
    "download",
    "createFolder",
    "rename",
    "delete",
  ]),
  read: new Set<ExplorerAction>(["open", "download"]),
}

export function can(permission: Permission, action: ExplorerAction): boolean {
  return ALLOWED_ACTIONS[permission].has(action)
}
