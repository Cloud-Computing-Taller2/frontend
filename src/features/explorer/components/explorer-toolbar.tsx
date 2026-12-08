import { ArrowDown, ArrowUp, FolderPlus, LayoutGrid, List } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { cn } from "@/lib/utils"

import { nextSort, SORT_LABELS } from "../utils/sort-items"

import type { SortBy, SortState } from "../utils/sort-items"

export type ExplorerView = "list" | "grid"

interface ExplorerToolbarProps {
  view: ExplorerView
  onViewChange: (view: ExplorerView) => void
  sort: SortState
  onSortChange: (sort: SortState) => void
  /** Si se entrega, muestra el botón "Nueva carpeta". */
  onCreateFolder?: () => void
  className?: string
}

const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortBy[]

/**
 * Barra con "Nueva carpeta" (si se permite), el criterio de orden, su
 * dirección y el selector lista/cuadrícula.
 */
export function ExplorerToolbar({
  view,
  onViewChange,
  sort,
  onSortChange,
  onCreateFolder,
  className,
}: ExplorerToolbarProps) {
  const ascending = sort.dir === "asc"

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {onCreateFolder && (
        <Button variant="outline" className="h-9" onClick={onCreateFolder}>
          <FolderPlus aria-hidden className="mr-2 size-4" />
          Nueva carpeta
        </Button>
      )}
      <div className="flex items-center gap-1">
        <Select
          value={sort.by}
          onValueChange={(by) => onSortChange(nextSort(sort, by as SortBy))}
        >
          <SelectTrigger className="h-9 w-36" aria-label="Ordenar por">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((by) => (
              <SelectItem key={by} value={by}>
                {SORT_LABELS[by]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label={ascending ? "Orden ascendente" : "Orden descendente"}
          title={ascending ? "Orden ascendente" : "Orden descendente"}
          onClick={() =>
            onSortChange({ ...sort, dir: ascending ? "desc" : "asc" })
          }
        >
          {ascending ? (
            <ArrowUp aria-hidden className="size-4" />
          ) : (
            <ArrowDown aria-hidden className="size-4" />
          )}
        </Button>
      </div>

      <div
        role="group"
        aria-label="Tipo de vista"
        className="flex items-center rounded-md border p-0.5"
      >
        <Toggle
          size="sm"
          className="h-8"
          pressed={view === "list"}
          onPressedChange={(pressed) => pressed && onViewChange("list")}
          aria-label="Vista de lista"
          title="Vista de lista"
        >
          <List aria-hidden className="size-4" />
        </Toggle>
        <Toggle
          size="sm"
          className="h-8"
          pressed={view === "grid"}
          onPressedChange={(pressed) => pressed && onViewChange("grid")}
          aria-label="Vista de cuadrícula"
          title="Vista de cuadrícula"
        >
          <LayoutGrid aria-hidden className="size-4" />
        </Toggle>
      </div>
    </div>
  )
}
