import type { ExplorerItem } from "../types"

export type SortBy = "name" | "date" | "size"
export type SortDirection = "asc" | "desc"

export interface SortState {
  by: SortBy
  dir: SortDirection
}

export const SORT_LABELS: Record<SortBy, string> = {
  name: "Nombre",
  date: "Fecha",
  size: "Tamaño",
}

export const DEFAULT_SORT: SortState = { by: "name", dir: "asc" }

/** Dirección inicial al elegir un criterio: lo más nuevo y lo más grande primero. */
const DEFAULT_DIRECTION: Record<SortBy, SortDirection> = {
  name: "asc",
  date: "desc",
  size: "desc",
}

/**
 * Siguiente orden al elegir un criterio (por ejemplo, al hacer clic en el
 * encabezado de una columna): si ya estaba activo invierte la dirección; si
 * no, usa la dirección inicial de ese criterio.
 */
export function nextSort(current: SortState, by: SortBy): SortState {
  if (current.by === by) {
    return { by, dir: current.dir === "asc" ? "desc" : "asc" }
  }
  return { by, dir: DEFAULT_DIRECTION[by] }
}

// "archivo2" antes que "archivo10"; sin distinguir mayúsculas ni tildes.
const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" })

function byName(a: ExplorerItem, b: ExplorerItem): number {
  return collator.compare(a.name, b.name)
}

function timestamp(item: ExplorerItem): number {
  const time = Date.parse(item.createdAt)
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time
}

function compare(a: ExplorerItem, b: ExplorerItem, by: SortBy): number {
  switch (by) {
    case "name":
      return byName(a, b)
    case "date": {
      const ta = timestamp(a)
      const tb = timestamp(b)
      return ta === tb ? 0 : ta < tb ? -1 : 1
    }
    case "size":
      // Las carpetas no tienen tamaño: entre ellas se ordenan por nombre.
      if (a.type === "file" && b.type === "file") {
        return a.sizeBytes - b.sizeBytes
      }
      return 0
  }
}

/**
 * Devuelve una copia ordenada. Las carpetas siempre van antes que los
 * archivos, sin importar la dirección. Los empates se resuelven por nombre
 * (ascendente) y luego por id, para que el orden sea estable.
 */
export function sortItems(
  items: ExplorerItem[],
  sort: SortState,
): ExplorerItem[] {
  const sign = sort.dir === "asc" ? 1 : -1

  return [...items].sort((a, b) => {
    if (a.type !== b.type) return a.type === "folder" ? -1 : 1

    const primary = compare(a, b, sort.by) * sign
    if (primary !== 0) return primary

    const tieByName = byName(a, b)
    if (tieByName !== 0) return tieByName

    return a.id.localeCompare(b.id, undefined, { numeric: true })
  })
}
