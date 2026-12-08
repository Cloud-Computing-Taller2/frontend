import { useRef } from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { FILE_KIND_LABELS, getFileKind } from "../utils/file-kind"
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

import type { ReactNode } from "react"
import type { ExplorerItem } from "../types"
import type { ItemAction } from "../utils/item-actions"
import type { ItemActionHandler } from "./item-actions-menu"

interface FileGridCardProps {
  item: ExplorerItem
  /** Abre la carpeta o el archivo. No se llama si el archivo se está subiendo o falló. */
  onOpen: (item: ExplorerItem) => void
  /** Acciones del menú "⋮" y del clic derecho (ver getItemActions). */
  actions: ItemAction[]
  onAction: ItemActionHandler
}

const cardClass =
  "group w-full rounded-lg border bg-card text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:bg-card"

const badgeClass =
  "absolute bottom-2 left-2 rounded-full bg-background/90 px-2 py-0.5 shadow-sm"

/**
 * Tarjeta de la vista de cuadrícula. Las carpetas son compactas (ícono y
 * nombre); los archivos tienen un área grande con el ícono y sus datos abajo.
 * El "⋮" va encima de la tarjeta, como hermano del botón (no dentro), para
 * no anidar botones.
 */
export function FileGridCard({
  item,
  onOpen,
  actions,
  onAction,
}: FileGridCardProps) {
  const menuRef = useRef<HTMLButtonElement>(null)
  const kind = getFileKind(item)
  const hasMenu = actions.length > 0

  const menu = (className: string) => (
    <ItemActionsMenu
      item={item}
      actions={actions}
      onAction={onAction}
      triggerRef={menuRef}
      className={cn("absolute", className)}
    />
  )

  const wrap = (card: ReactNode) => (
    <ItemContextMenu
      item={item}
      actions={actions}
      onAction={onAction}
      triggerRef={menuRef}
    >
      <div className="relative">{card}</div>
    </ItemContextMenu>
  )

  if (item.type === "folder") {
    return wrap(
      <>
        <button
          type="button"
          onClick={() => onOpen(item)}
          title={item.name}
          className={cn(
            cardClass,
            "flex items-center gap-3 px-3 py-3",
            hasMenu && "pr-11",
          )}
        >
          <FileTypeIcon kind={kind} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {item.name}
          </span>
          <SharedBadge shared={item.shared} />
        </button>
        {menu("right-1.5 top-1/2 -translate-y-1/2")}
      </>,
    )
  }

  const uploading = isUploadingItem(item)
  const failed = isFailedItem(item)
  const unavailable = isUnavailableItem(item)

  return wrap(
    <>
      <button
        type="button"
        disabled={unavailable}
        aria-busy={uploading || undefined}
        onClick={() => onOpen(item)}
        title={`${item.name} · ${FILE_KIND_LABELS[kind]} · ${formatBytes(item.sizeBytes)}`}
        className={cn(cardClass, "flex flex-col overflow-hidden")}
      >
        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-muted/50">
          <FileTypeIcon
            kind={kind}
            className={cn("size-12", unavailable && "opacity-40")}
          />
          {uploading && (
            <UploadingIndicator status={item.status} className={badgeClass} />
          )}
          {failed && <UploadErrorBadge className={badgeClass} />}
        </div>
        <div className="w-full space-y-0.5 px-3 py-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-sm font-medium",
                unavailable && "text-muted-foreground",
              )}
            >
              {item.name}
            </span>
            <SharedBadge shared={item.shared} />
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {formatBytes(item.sizeBytes)} ·{" "}
            <Tooltip>
              <TooltipTrigger asChild>
                <time dateTime={item.createdAt}>
                  {formatDate(item.createdAt)}
                </time>
              </TooltipTrigger>
              <TooltipContent>{formatFullDate(item.createdAt)}</TooltipContent>
            </Tooltip>
          </p>
        </div>
      </button>
      {menu("right-1.5 top-1.5 bg-background/80 hover:bg-background")}
    </>,
  )
}
