import { useCallback, useMemo, useRef, useState } from "react"

import type { ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"

import { DeleteDialog } from "./components/delete-dialog"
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
import { extensionOf } from "./utils/mime-types"
import { can } from "./utils/permissions"
import { validateFileRename } from "./utils/validate-name"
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
  /**
   * Cambia el nombre (ya validado y sin espacios en los extremos). Si se
   * rechaza, el diálogo muestra el message del ApiRequestError y queda
   * abierto. Sin este callback no aparece "Renombrar".
   */
  onRename?: (item: ExplorerItem, name: string) => Promise<void>
  /**
   * Elimina el elemento (en carpetas, con todo su contenido) después de
   * confirmar. Si se rechaza, el diálogo muestra el message del
   * ApiRequestError y queda abierto. Sin este callback no aparece "Eliminar".
   */
  onDelete?: (item: ExplorerItem) => Promise<void>
  /**
   * Botones extra para la barra, junto a "Nueva carpeta" (por ejemplo,
   * "Subir archivo" del módulo de carga). Se muestran siempre: quien los
   * pasa decide si corresponden según el permiso o el estado.
   */
  toolbarActions?: ReactNode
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
  onRename,
  onDelete,
  toolbarActions,
  defaultView = "list",
  defaultSort = DEFAULT_SORT,
  className,
}: ExplorerPageProps) {
  const [view, setView] = useState<ExplorerView>(defaultView)
  const [sort, setSort] = useState<SortState>(defaultSort)
  const [creatingFolder, setCreatingFolder] = useState(false)
  const createFocus = useReturnFocus()
  // El elemento se guarda aparte de "abierto" para que el diálogo conserve
  // sus textos mientras se anima al cerrarse.
  const [renameTarget, setRenameTarget] = useState<ExplorerItem | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const renameFocus = useReturnFocus()
  const [deleteTarget, setDeleteTarget] = useState<ExplorerItem | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  // Tras eliminar, el "⋮" ya no existe: el foco va al contenido.
  const contentRef = useRef<HTMLDivElement>(null)
  const deleteFocus = useReturnFocus(contentRef)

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
    if (onRename) enabled.add("rename")
    if (onDelete) enabled.add("delete")
    return enabled
  }, [onDownload, onShare, onRename, onDelete])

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

  const handleAction: ItemActionHandler = (item, action, returnFocusTo) => {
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
      case "rename":
        renameFocus.capture(returnFocusTo)
        setRenameTarget(item)
        setRenameOpen(true)
        break
      case "delete":
        deleteFocus.capture(returnFocusTo)
        setDeleteTarget(item)
        setDeleteOpen(true)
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
          actions={toolbarActions}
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

      <div ref={contentRef} tabIndex={-1} className="outline-none">
        {renderContent()}
      </div>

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

      {onRename && renameTarget && (
        <NameDialog
          open={renameOpen}
          onOpenChange={setRenameOpen}
          title={
            renameTarget.type === "folder"
              ? "Renombrar carpeta"
              : "Renombrar archivo"
          }
          description={`Nombre actual: «${renameTarget.name}».`}
          submitLabel="Guardar"
          pendingLabel="Guardando…"
          initialValue={renameTarget.name}
          // En archivos se selecciona el nombre sin la extensión.
          selectionEnd={
            renameTarget.type === "file" && extensionOf(renameTarget.name)
              ? renameTarget.name.lastIndexOf(".")
              : undefined
          }
          validate={
            renameTarget.type === "file"
              ? (name) =>
                  validateFileRename(
                    renameTarget.name,
                    renameTarget.contentType,
                    name,
                  )
              : undefined
          }
          onSubmit={async (name) => {
            await onRename(renameTarget, name)
            toast({ title: "Nombre actualizado" })
          }}
          onCloseAutoFocus={renameFocus.onCloseAutoFocus}
        />
      )}

      {onDelete && deleteTarget && (
        <DeleteDialog
          item={deleteTarget}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onConfirm={async () => {
            await onDelete(deleteTarget)
            // Su "⋮" va a desaparecer cuando la lista se actualice: el
            // foco va al contenido sin depender de cuándo ocurra eso.
            deleteFocus.clear()
            toast({ title: "Eliminado" })
          }}
          onCloseAutoFocus={deleteFocus.onCloseAutoFocus}
        />
      )}
    </div>
  )
}
