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

import type { ExplorerItem, FileItem, NavTarget } from "../types"
import type { SortBy, SortState } from "../utils/sort-items"

interface FileListViewProps {
  /** Elementos ya filtrados y ordenados. */
  items: ExplorerItem[]
  sort: SortState
  onSortChange: (sort: SortState) => void
  onNavigate: (target: NavTarget) => void
  onOpenFile: (item: FileItem) => void
  className?: string
}

/** Vista de lista: tabla con encabezados que ordenan al hacer clic. */
export function FileListView({
  items,
  sort,
  onSortChange,
  onNavigate,
  onOpenFile,
  className,
}: FileListViewProps) {
  const open = (item: ExplorerItem) =>
    item.type === "folder"
      ? onNavigate({ kind: "folder", id: item.id })
      : onOpenFile(item)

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
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <FileListRow
              key={`${item.type}-${item.id}`}
              item={item}
              onOpen={open}
              showOwner={showOwner}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
