import { useCallback } from "react"

import { toast } from "@/components/ui/use-toast"

import { downloadFile } from "./download"
import { ExplorerPage } from "./explorer-page"
import { useExplorerMutations } from "./hooks/use-explorer-mutations"
import { useFolderContents } from "./hooks/use-folder-contents"
import { getErrorMessage } from "./utils/api-errors"
import { getContentsErrorText, toExplorerStatus } from "./utils/contents-state"

import type { ExplorerPageProps } from "./explorer-page"
import type { ExplorerItem, FileItem, NavTarget } from "./types"

export interface ConnectedExplorerProps extends Pick<
  ExplorerPageProps,
  "defaultView" | "defaultSort" | "className" | "toolbarActions"
> {
  /**
   * Qué mostrar: "Mi unidad" o una carpeta. Con { kind: "shared" } no
   * muestra nada: esa pantalla es de otro módulo.
   */
  target: NavTarget
  /** La ruta decide adónde navegar (ver ExplorerPage). */
  onNavigate: (target: NavTarget) => void
  /** Comparte el elemento. Sin este callback no aparece "Compartir". */
  onShare?: (item: ExplorerItem) => Promise<void>
  /** Al abrir un archivo. Si no se entrega, el archivo se descarga. */
  onOpenFile?: (item: FileItem) => void
}

/**
 * ExplorerPage conectado a la API: pide el contenido con TanStack Query y
 * hace crear, renombrar, eliminar y descargar. Cada acción termina cuando
 * la lista ya se refrescó. Necesita un QueryClientProvider más arriba.
 */
export function ConnectedExplorer({
  target,
  onNavigate,
  onShare,
  onOpenFile,
  ...pageProps
}: ConnectedExplorerProps) {
  const query = useFolderContents(target)
  const { create, rename, remove } = useExplorerMutations()

  const folderId = query.data?.folder.id
  const status = toExplorerStatus(query)
  const errorText =
    status === "error" ? getContentsErrorText(query.error) : undefined

  const handleDownload = useCallback(
    (item: FileItem) => downloadFile(item.id),
    [],
  )

  // Sin onOpenFile, abrir un archivo es descargarlo; como no hay diálogo
  // que muestre el error, va a un toast (igual que «Descargar»).
  const openFileByDownloading = useCallback((item: FileItem) => {
    downloadFile(item.id).catch((error: unknown) =>
      toast({
        variant: "destructive",
        title: "No se pudo descargar",
        description: getErrorMessage(error),
      }),
    )
  }, [])

  if (target.kind === "shared") return null

  return (
    <ExplorerPage
      {...pageProps}
      data={query.data}
      status={status}
      errorTitle={errorText?.title}
      errorMessage={errorText?.message}
      onRetry={errorText?.retryable ? () => void query.refetch() : undefined}
      onNavigate={onNavigate}
      onOpenFile={onOpenFile ?? openFileByDownloading}
      onCreateFolder={
        folderId
          ? async (name) => {
              await create.mutateAsync({ name, parentId: folderId })
            }
          : undefined
      }
      onDownload={handleDownload}
      onShare={onShare}
      onRename={async (item, name) => {
        await rename.mutateAsync({ item, name })
      }}
      onDelete={async (item) => {
        await remove.mutateAsync(item)
      }}
    />
  )
}
