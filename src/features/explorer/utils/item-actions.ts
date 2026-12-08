import { can } from "./permissions"
import { isUnavailableItem } from "./visible-items"

import type { ExplorerItem } from "../types"

/** Acciones del menú "⋮" y del clic derecho, en el orden en que se muestran. */
export const ITEM_ACTIONS = [
  "open",
  "download",
  "rename",
  "share",
  "delete",
] as const

export type ItemAction = (typeof ITEM_ACTIONS)[number]

/**
 * Única definición de qué acciones tiene un elemento. Lo no permitido se
 * oculta (no se deshabilita):
 * - Archivo subiendo, en cola o con error: solo Eliminar.
 * - Abrir: carpetas y archivos listos.
 * - Descargar: solo archivos listos, nunca carpetas.
 * - Renombrar, Compartir (solo owner) y Eliminar: según can(permiso).
 *
 * `enabled` deja solo las acciones que la pantalla sabe hacer (las que
 * tienen callback); si no viene, se consideran todas.
 */
export function getItemActions(
  item: ExplorerItem,
  enabled?: ReadonlySet<ItemAction>,
): ItemAction[] {
  const { permission } = item
  const unavailable = isUnavailableItem(item)

  const allowed: Record<ItemAction, boolean> = {
    open: !unavailable && can(permission, "open"),
    download:
      item.type === "file" && !unavailable && can(permission, "download"),
    rename: !unavailable && can(permission, "rename"),
    share: !unavailable && can(permission, "share"),
    delete: can(permission, "delete"),
  }

  return ITEM_ACTIONS.filter(
    (action) => allowed[action] && (!enabled || enabled.has(action)),
  )
}
