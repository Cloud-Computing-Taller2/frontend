import { useMemo, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { ExplorerBreadcrumbs } from "./components/explorer-breadcrumbs"
import { ExplorerEmpty } from "./components/explorer-empty"
import { ExplorerError } from "./components/explorer-error"
import { ExplorerSkeleton } from "./components/explorer-skeleton"
import { ExplorerToolbar } from "./components/explorer-toolbar"
import { FileGridView } from "./components/file-grid-view"
import { FileListView } from "./components/file-list-view"
import { can } from "./utils/permissions"
import { DEFAULT_SORT, sortItems } from "./utils/sort-items"
import { getVisibleItems } from "./utils/visible-items"

import type { ExplorerView } from "./components/explorer-toolbar"
import type { FileItem, FolderContents, NavTarget } from "./types"
import type { SortState } from "./utils/sort-items"

export type ExplorerStatus = "loading" | "error" | "success"

export interface ExplorerPageProps {
  /** Contenido ya adaptado (ver adapters.ts). Puede faltar mientras carga. */
  data?: FolderContents
  status: ExplorerStatus
  /**
   * Textos del estado de error; si se omiten se usan los genéricos.
   * Para un ApiRequestError, pasa su message tal cual en errorMessage
   * (getErrorMessage lo hace).
   */
  errorTitle?: string
  errorMessage?: string
  /** Si se entrega, el estado de error muestra "Reintentar". */
  onRetry?: () => void
  /**
   * Destino elegido: Mi unidad, Compartido conmigo (pantalla de otro módulo)
   * o una carpeta. La ruta oficial decide adónde navegar.
   */
  onNavigate: (target: NavTarget) => void
  /** Se llama al abrir un archivo listo. En la etapa 2 será la descarga. */
  onOpenFile: (item: FileItem) => void
  defaultView?: ExplorerView
  defaultSort?: SortState
  className?: string
}

/**
 * Pantalla del explorador: ruta de navegación, barra de orden y vista, y el
 * contenido de la carpeta en lista o cuadrícula con sus estados de carga,
 * vacío y error. No obtiene datos: los recibe por props.
 */
export function ExplorerPage({
  data,
  status,
  errorTitle,
  errorMessage,
  onRetry,
  onNavigate,
  onOpenFile,
  defaultView = "list",
  defaultSort = DEFAULT_SORT,
  className,
}: ExplorerPageProps) {
  const [view, setView] = useState<ExplorerView>(defaultView)
  const [sort, setSort] = useState<SortState>(defaultSort)

  const items = useMemo(
    () => (data ? sortItems(getVisibleItems(data.items), sort) : []),
    [data, sort],
  )

  const renderContent = () => {
    if (status === "loading") return <ExplorerSkeleton view={view} />

    if (status === "error" || !data) {
      return (
        <ExplorerError
          title={errorTitle}
          message={errorMessage}
          onRetry={onRetry}
        />
      )
    }

    if (items.length === 0) {
      return (
        <ExplorerEmpty
          canCreate={can(data.folder.permission, "createFolder")}
        />
      )
    }

    return view === "list" ? (
      <FileListView
        items={items}
        sort={sort}
        onSortChange={setSort}
        onNavigate={onNavigate}
        onOpenFile={onOpenFile}
      />
    ) : (
      <FileGridView
        items={items}
        onNavigate={onNavigate}
        onOpenFile={onOpenFile}
      />
    )
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        {data ? (
          <ExplorerBreadcrumbs
            path={data.path}
            currentName={data.folder.name}
            onNavigate={onNavigate}
          />
        ) : status === "loading" ? (
          <Skeleton className="h-7 w-48" />
        ) : (
          <div />
        )}
        <ExplorerToolbar
          view={view}
          onViewChange={setView}
          sort={sort}
          onSortChange={setSort}
        />
      </div>

      {renderContent()}
    </div>
  )
}
