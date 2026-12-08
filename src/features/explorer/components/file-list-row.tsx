import { useRef } from "react"

import { TableCell, TableRow } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { getFileKind } from "../utils/file-kind"
import { formatBytes } from "../utils/format-bytes"
import { formatDate, formatFullDate } from "../utils/format-date"
import {
  isFailedItem,
  isUnavailableItem,
  isUploadingItem,
} from "../utils/visible-items"
import { FileTypeIcon } from "./file-type-icon"
import { ItemActionsMenu, ItemContextMenu } from "./item-actions-menu"
import { SharedBadge } from "./shared-badge"
import { UploadErrorBadge } from "./upload-error-badge"
import { UploadingIndicator } from "./uploading-indicator"

import type { ExplorerItem } from "../types"
import type { ItemAction } from "../utils/item-actions"
import type { ItemActionHandler } from "./item-actions-menu"

interface FileListRowProps {
  item: ExplorerItem
  /** Abre la carpeta o el archivo. No se llama si el archivo se está subiendo o falló. */
  onOpen: (item: ExplorerItem) => void
  /** Muestra la celda Propietario (la tabla la oculta si nadie trae ownerName). */
  showOwner?: boolean
  /** Acciones del menú "⋮" y del clic derecho (ver getItemActions). */
  actions: ItemAction[]
  onAction: ItemActionHandler
}

/**
 * Una fila de la vista de lista: nombre, propietario, fecha, tamaño y el
 * menú de acciones (también con clic derecho).
 */
export function FileListRow({
  item,
  onOpen,
  showOwner = false,
  actions,
  onAction,
}: FileListRowProps) {
  const menuRef = useRef<HTMLButtonElement>(null)
  const uploading = isUploadingItem(item)
  const failed = isFailedItem(item)
  const unavailable = isUnavailableItem(item)

  return (
    <ItemContextMenu
      item={item}
      actions={actions}
      onAction={onAction}
      triggerRef={menuRef}
    >
      <TableRow
        className={cn(unavailable && "text-muted-foreground")}
        aria-busy={uploading || undefined}
      >
        <TableCell className="max-w-0 py-2">
          <div className="flex min-w-0 items-center gap-3">
            <FileTypeIcon
              kind={getFileKind(item)}
              className={cn(unavailable && "opacity-50")}
            />
            <button
              type="button"
              disabled={unavailable}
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
            {failed && <UploadErrorBadge className="shrink-0" />}
          </div>
        </TableCell>
        {showOwner && (
          <TableCell className="hidden py-2 text-muted-foreground md:table-cell">
            {item.ownerName ?? "—"}
          </TableCell>
        )}
        <TableCell className="hidden whitespace-nowrap py-2 text-muted-foreground sm:table-cell">
          <Tooltip>
            <TooltipTrigger asChild>
              <time dateTime={item.createdAt}>
                {formatDate(item.createdAt)}
              </time>
            </TooltipTrigger>
            <TooltipContent>{formatFullDate(item.createdAt)}</TooltipContent>
          </Tooltip>
        </TableCell>
        <TableCell className="whitespace-nowrap py-2 text-right text-muted-foreground">
          {item.type === "file" ? formatBytes(item.sizeBytes) : "—"}
        </TableCell>
        <TableCell className="w-12 py-1 pr-2 text-right">
          <ItemActionsMenu
            item={item}
            actions={actions}
            onAction={onAction}
            triggerRef={menuRef}
          />
        </TableCell>
      </TableRow>
    </ItemContextMenu>
  )
}
