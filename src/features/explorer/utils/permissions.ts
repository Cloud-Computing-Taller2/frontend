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
