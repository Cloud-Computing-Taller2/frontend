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
import { SharedBadge } from "./shared-badge"
import { UploadErrorBadge } from "./upload-error-badge"
import { UploadingIndicator } from "./uploading-indicator"

import type { ExplorerItem } from "../types"

interface FileGridCardProps {
  item: ExplorerItem
  /** Abre la carpeta o el archivo. No se llama si el archivo se está subiendo o falló. */
  onOpen: (item: ExplorerItem) => void
}

const cardClass =
  "group w-full rounded-lg border bg-card text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:bg-card"

/**
 * Tarjeta de la vista de cuadrícula. Las carpetas son compactas (ícono y
 * nombre); los archivos tienen un área grande con el ícono y sus datos abajo.
 */
export function FileGridCard({ item, onOpen }: FileGridCardProps) {
  const kind = getFileKind(item)

  if (item.type === "folder") {
    return (
      <button
        type="button"
        onClick={() => onOpen(item)}
        title={item.name}
        className={cn(cardClass, "flex items-center gap-3 px-3 py-3")}
      >
        <FileTypeIcon kind={kind} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {item.name}
        </span>
        <SharedBadge shared={item.shared} />
      </button>
    )
  }

  const uploading = isUploadingItem(item)
  const failed = isFailedItem(item)
  const unavailable = isUnavailableItem(item)

  return (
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
          <UploadingIndicator
            status={item.status}
            className="absolute bottom-2 left-2 rounded-full bg-background/90 px-2 py-0.5 shadow-sm"
          />
        )}
        {failed && (
          <UploadErrorBadge className="absolute bottom-2 left-2 rounded-full bg-background/90 px-2 py-0.5 shadow-sm" />
        )}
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
  )
}
