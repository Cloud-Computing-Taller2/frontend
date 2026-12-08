/**
 * Migas de pan armadas con el recorrido de navegación (el backend no las
 * envía). El recorrido incluye la carpeta actual y siempre empieza en
 * "Mi unidad". Se guarda en sessionStorage para sobrevivir a cambios de ruta
 * y recargas; cualquier fallo de lectura vuelve a [Mi unidad].
 */
import { ROOT_FOLDER_NAME } from "../adapters"

import type { Breadcrumb, CurrentFolder } from "../types"

export type TrailFolder = Pick<CurrentFolder, "id" | "name" | "parentId">

export const ROOT_CRUMB: Breadcrumb = { id: null, name: ROOT_FOLDER_NAME }

export const TRAIL_STORAGE_KEY = "explorer:breadcrumb-trail"

/**
 * Siguiente recorrido al mostrar `folder`:
 * - la raíz → [Mi unidad]
 * - una carpeta que ya está en el recorrido (se volvió) → se recorta ahí
 * - una hija de la última carpeta (se entró) → se agrega al final
 * - cualquier otra (entrada directa) → [Mi unidad, carpeta]
 */
export function nextTrail(
  trail: Breadcrumb[],
  folder: TrailFolder,
): Breadcrumb[] {
  if (folder.id === null) return [ROOT_CRUMB]

  const crumb: Breadcrumb = { id: folder.id, name: folder.name }
  const base = isValidTrail(trail) ? trail : [ROOT_CRUMB]

  const index = base.findIndex((c) => c.id === folder.id)
  // El nombre se actualiza por si la carpeta fue renombrada.
  if (index >= 0) return [...base.slice(0, index), crumb]

  const last = base[base.length - 1]
  if (last && last.id === folder.parentId) return [...base, crumb]

  return [ROOT_CRUMB, crumb]
}

/** Ancestros de la carpeta actual: lo que muestran las migas de pan. */
export function toBreadcrumbs(trail: Breadcrumb[]): Breadcrumb[] {
  return trail.slice(0, -1)
}

function isCrumb(value: unknown): value is Breadcrumb {
  if (typeof value !== "object" || value === null) return false
  const { id, name } = value as Record<string, unknown>
  return (id === null || typeof id === "string") && typeof name === "string"
}

/** Un recorrido válido es un arreglo de migas que empieza en la raíz. */
export function isValidTrail(value: unknown): value is Breadcrumb[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(isCrumb) &&
    (value[0] as Breadcrumb).id === null
  )
}

/** Interpreta el valor guardado; si no sirve, devuelve [Mi unidad]. */
export function parseTrail(raw: string | null): Breadcrumb[] {
  if (raw === null) return [ROOT_CRUMB]
  try {
    const value: unknown = JSON.parse(raw)
    return isValidTrail(value) ? value : [ROOT_CRUMB]
  } catch {
    return [ROOT_CRUMB]
  }
}

type TrailStorage = Pick<Storage, "getItem" | "setItem">

/** sessionStorage, o undefined si no existe o el navegador lo bloquea. */
export function getSessionStorage(): TrailStorage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}

export function readTrail(storage: TrailStorage | undefined): Breadcrumb[] {
  try {
    return parseTrail(storage?.getItem(TRAIL_STORAGE_KEY) ?? null)
  } catch {
    return [ROOT_CRUMB]
  }
}

/** Guarda el recorrido; si el storage falla, se ignora. */
export function writeTrail(
  trail: Breadcrumb[],
  storage: TrailStorage | undefined,
): void {
  try {
    storage?.setItem(TRAIL_STORAGE_KEY, JSON.stringify(trail))
  } catch {
    // Sin storage las migas igual funcionan dentro de la misma pantalla.
  }
}
