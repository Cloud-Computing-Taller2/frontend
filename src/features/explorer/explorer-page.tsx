import { useCallback, useMemo, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"

import { ExplorerBreadcrumbs } from "./components/explorer-breadcrumbs"
import { ExplorerEmpty } from "./components/explorer-empty"
import { ExplorerError } from "./components/explorer-error"
import { ExplorerSkeleton } from "./components/explorer-skeleton"
import { ExplorerToolbar } from "./components/explorer-toolbar"
import { FileGridView } from "./components/file-grid-view"
import { FileListView } from "./components/file-list-view"
import { NameDialog } from "./components/name-dialog"
import { useReturnFocus } from "./hooks/use-return-focus"
import { getErrorMessage } from "./utils/api-errors"
import { getItemActions } from "./utils/item-actions"
import { can } from "./utils/permissions"
import { DEFAULT_SORT, sortItems } from "./utils/sort-items"
import { getVisibleItems } from "./utils/visible-items"

import type { ExplorerView } from "./components/explorer-toolbar"
import type { ItemActionHandler } from "./components/item-actions-menu"
import type { ExplorerItem, FileItem, FolderContents, NavTarget } from "./types"
import type { ItemAction } from "./utils/item-actions"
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
  /** Se llama al abrir un archivo listo (clic en el nombre o «Abrir»). */
  onOpenFile: (item: FileItem) => void
  /**
   * Crea una carpeta con ese nombre (ya validado y sin espacios en los
   * extremos) dentro de la carpeta actual. Si se rechaza, el diálogo
   * muestra el message del ApiRequestError y queda abierto. Si no se
   * entrega, o el permiso no lo permite, no aparece "Nueva carpeta".
   */
  onCreateFolder?: (name: string) => Promise<void>
  /**
   * Descarga un archivo listo. Si se rechaza, el error se muestra en un
   * toast. Sin este callback no aparece "Descargar".
   */
  onDownload?: (item: FileItem) => Promise<void>
  /**
   * Comparte el elemento (solo owner). Si se rechaza, el error se muestra
   * en un toast. Sin este callback no aparece "Compartir".
   */
  onShare?: (item: ExplorerItem) => Promise<void>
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
  onCreateFolder,
  onDownload,
  onShare,
  defaultView = "list",
  defaultSort = DEFAULT_SORT,
  className,
}: ExplorerPageProps) {
  const [view, setView] = useState<ExplorerView>(defaultView)
  const [sort, setSort] = useState<SortState>(defaultSort)
  const [creatingFolder, setCreatingFolder] = useState(false)
  const createFocus = useReturnFocus()

  const canCreateFolder =
    status === "success" &&
    !!data &&
    !!onCreateFolder &&
    can(data.folder.permission, "createFolder")

  const openItem = useCallback(
    (item: ExplorerItem) =>
      item.type === "folder"
        ? onNavigate({ kind: "folder", id: item.id })
        : onOpenFile(item),
    [onNavigate, onOpenFile],
  )

  // Solo se ofrecen las acciones que tienen callback.
  const enabledActions = useMemo(() => {
    const enabled = new Set<ItemAction>(["open"])
    if (onDownload) enabled.add("download")
    if (onShare) enabled.add("share")
    return enabled
  }, [onDownload, onShare])

  const getActions = useCallback(
    (item: ExplorerItem) => getItemActions(item, enabledActions),
    [enabledActions],
  )

  /** Corre una acción sin diálogo; si falla, avisa con un toast. */
  const runWithToast = async (
    errorTitle: string,
    action: () => Promise<void>,
  ) => {
    try {
      await action()
    } catch (error) {
      toast({
        variant: "destructive",
        title: errorTitle,
        description: getErrorMessage(error),
      })
    }
  }

  const handleAction: ItemActionHandler = (item, action) => {
    switch (action) {
      case "open":
        openItem(item)
        break
      case "download":
        if (item.type === "file" && onDownload) {
          void runWithToast("No se pudo descargar", () => onDownload(item))
        }
        break
      case "share":
        if (onShare) {
          void runWithToast("No se pudo compartir", () => onShare(item))
        }
        break
      // Renombrar y Eliminar llegan en los bloques siguientes.
      case "rename":
      case "delete":
        break
    }
  }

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
        onOpen={openItem}
        getActions={getActions}
        onAction={handleAction}
      />
    ) : (
      <FileGridView
        items={items}
        onOpen={openItem}
        getActions={getActions}
        onAction={handleAction}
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
          onCreateFolder={
            canCreateFolder
              ? () => {
                  createFocus.capture()
                  setCreatingFolder(true)
                }
              : undefined
          }
        />
      </div>

      {renderContent()}

      {onCreateFolder && (
        <NameDialog
          open={creatingFolder}
          onOpenChange={setCreatingFolder}
          title="Nueva carpeta"
          description={`Se creará dentro de «${data?.folder.name ?? ""}».`}
          submitLabel="Crear"
          pendingLabel="Creando…"
          onSubmit={async (name) => {
            await onCreateFolder(name)
            toast({ title: "Carpeta creada" })
          }}
          onCloseAutoFocus={createFocus.onCloseAutoFocus}
        />
      )}
    </div>
  )
}
