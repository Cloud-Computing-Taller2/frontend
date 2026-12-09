import { useState } from "react"
import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleSlash,
  Clock,
  Hourglass,
  File,
  LoaderCircle,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

import { formatSize } from "../utils/format-size"
import { panelTitle, STATUS_LABELS } from "../utils/status-labels"
import { isFinalStatus } from "../types"
import { useUploads } from "../uploads-context"
import { countActive, type UploadItem } from "../uploads-reducer"

function StatusIcon({ item }: { item: UploadItem }) {
  const base = "size-4 shrink-0"
  switch (item.status) {
    case "pending":
      return (
        <Hourglass aria-hidden className={cn(base, "text-muted-foreground")} />
      )
    case "sending":
      return <File aria-hidden className={cn(base, "text-muted-foreground")} />
    case "queued":
      return <Clock aria-hidden className={cn(base, "text-muted-foreground")} />
    case "uploading":
      return (
        <LoaderCircle
          aria-hidden
          className={cn(base, "animate-spin text-primary")}
        />
      )
    case "ready":
      return (
        <CircleCheck aria-hidden className={cn(base, "text-emerald-600")} />
      )
    case "cancelled":
      return (
        <CircleSlash
          aria-hidden
          className={cn(base, "text-muted-foreground")}
        />
      )
    case "error":
      return (
        <CircleAlert aria-hidden className={cn(base, "text-destructive")} />
      )
  }
}

function UploadRow({ item }: { item: UploadItem }) {
  const { cancel, dismiss } = useUploads()
  const finished = isFinalStatus(item.status)
  const detail =
    item.status === "sending"
      ? `${STATUS_LABELS.sending} · ${item.progress} %`
      : item.cancelling
        ? "Cancelando…"
        : STATUS_LABELS[item.status]

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5">
        <StatusIcon item={item} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate text-sm font-medium" title={item.name}>
          {item.name}
        </p>
        {item.status === "sending" && (
          <Progress
            value={item.progress}
            className="h-1.5"
            aria-label={`Progreso de ${item.name}`}
          />
        )}
        <p
          className={cn(
            "text-xs text-muted-foreground",
            item.status === "error" && "text-destructive",
          )}
          role="status"
        >
          {detail} · {formatSize(item.sizeBytes)}
        </p>
        {item.error && <p className="text-xs text-destructive">{item.error}</p>}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0"
        disabled={item.cancelling}
        onClick={() =>
          finished ? dismiss(item.localId) : cancel(item.localId)
        }
        aria-label={
          finished ? `Quitar ${item.name}` : `Cancelar carga de ${item.name}`
        }
        title={finished ? "Quitar" : "Cancelar"}
      >
        <X className="size-4" />
      </Button>
    </li>
  )
}

/** Panel de cargas tipo Drive, fijo abajo a la derecha. */
export function UploadPanel() {
  const { items, clearFinished } = useUploads()
  const [collapsed, setCollapsed] = useState(false)

  if (items.length === 0) return null

  const active = countActive(items)

  return (
    <section
      aria-label="Cargas de archivos"
      className="fixed bottom-4 right-4 z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border bg-card shadow-lg"
    >
      <header className="flex items-center gap-2 bg-muted px-4 py-2">
        <h2 className="flex-1 text-sm font-semibold">
          {panelTitle(active, items.length)}
        </h2>
        {active === 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={clearFinished}
          >
            Limpiar
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Mostrar cargas" : "Ocultar cargas"}
        >
          {collapsed ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </Button>
      </header>
      {!collapsed && (
        <ul className="max-h-80 divide-y overflow-y-auto">
          {items.map((item) => (
            <UploadRow key={item.localId} item={item} />
          ))}
        </ul>
      )}
    </section>
  )
}
