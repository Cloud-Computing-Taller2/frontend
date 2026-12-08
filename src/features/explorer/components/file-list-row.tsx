import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { getFileKind } from "../utils/file-kind"
import { formatBytes } from "../utils/format-bytes"
import { formatDate, formatFullDate } from "../utils/format-date"
import { isUploadingItem } from "../utils/visible-items"
import { FileTypeIcon } from "./file-type-icon"
import { SharedBadge } from "./shared-badge"
import { UploadingIndicator } from "./uploading-indicator"

import type { ExplorerItem } from "../types"

interface FileListRowProps {
  item: ExplorerItem
  /** Abre la carpeta o el archivo. No se llama si el archivo aún se está subiendo. */
  onOpen: (item: ExplorerItem) => void
  /** Muestra la celda Propietario (la tabla la oculta si nadie trae ownerName). */
  showOwner?: boolean
}

/** Una fila de la vista de lista: nombre, propietario, fecha y tamaño. */
export function FileListRow({
  item,
  onOpen,
  showOwner = false,
}: FileListRowProps) {
  const uploading = isUploadingItem(item)

  return (
    <TableRow
      className={cn(uploading && "text-muted-foreground")}
      aria-busy={uploading || undefined}
    >
      <TableCell className="max-w-0 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <FileTypeIcon
            kind={getFileKind(item)}
            className={cn(uploading && "opacity-50")}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => onOpen(item)}
            title={item.name}
            className="min-w-0 truncate rounded-sm text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:no-underline"
          >
            {item.name}
          </button>
          <SharedBadge shared={item.shared} />
          {uploading && (
            <UploadingIndicator status={item.status} className="shrink-0" />
          )}
        </div>
      </TableCell>
      {showOwner && (
        <TableCell className="hidden py-2 text-muted-foreground md:table-cell">
          {item.ownerName ?? "—"}
        </TableCell>
      )}
      <TableCell
        className="hidden whitespace-nowrap py-2 text-muted-foreground sm:table-cell"
        title={formatFullDate(item.createdAt)}
      >
        {formatDate(item.createdAt)}
      </TableCell>
      <TableCell className="whitespace-nowrap py-2 text-right text-muted-foreground">
        {item.type === "file" ? formatBytes(item.sizeBytes) : "—"}
      </TableCell>
    </TableRow>
  )
}
