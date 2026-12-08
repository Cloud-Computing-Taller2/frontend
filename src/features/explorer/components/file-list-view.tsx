import { ArrowDown, ArrowUp } from "lucide-react"

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { nextSort, SORT_LABELS } from "../utils/sort-items"
import { FileListRow } from "./file-list-row"

import type { ExplorerItem } from "../types"
import type { ItemAction } from "../utils/item-actions"
import type { SortBy, SortState } from "../utils/sort-items"
import type { ItemActionHandler } from "./item-actions-menu"

interface FileListViewProps {
  /** Elementos ya filtrados y ordenados. */
  items: ExplorerItem[]
  sort: SortState
  onSortChange: (sort: SortState) => void
  /** Abre la carpeta o el archivo (clic en el nombre). */
  onOpen: (item: ExplorerItem) => void
  getActions: (item: ExplorerItem) => ItemAction[]
  onAction: ItemActionHandler
  className?: string
}

/** Vista de lista: tabla con encabezados que ordenan al hacer clic. */
export function FileListView({
  items,
  sort,
  onSortChange,
  onOpen,
  getActions,
  onAction,
  className,
}: FileListViewProps) {
  // Si ningún elemento trae ownerName, se oculta la columna Propietario.
  const showOwner = items.some((item) => item.ownerName !== undefined)

  const sortableHead = (by: SortBy, headClassName?: string) => {
    const active = sort.by === by
    const Arrow = sort.dir === "asc" ? ArrowUp : ArrowDown

    return (
      <TableHead
        className={headClassName}
        aria-sort={
          active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"
        }
      >
        <button
          type="button"
          onClick={() => onSortChange(nextSort(sort, by))}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            active && "text-foreground",
          )}
        >
          {SORT_LABELS[by]}
          {active && <Arrow aria-hidden className="size-3.5" />}
        </button>
      </TableHead>
    )
  }

  return (
    <div className={cn("rounded-md border", className)}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {sortableHead("name")}
            {showOwner && (
              <TableHead className="hidden w-40 md:table-cell">
                Propietario
              </TableHead>
            )}
            {sortableHead("date", "hidden w-32 sm:table-cell")}
            {sortableHead("size", "w-28 text-right")}
            <TableHead className="w-12">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <FileListRow
              key={`${item.type}-${item.id}`}
              item={item}
              onOpen={onOpen}
              showOwner={showOwner}
              actions={getActions(item)}
              onAction={onAction}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
