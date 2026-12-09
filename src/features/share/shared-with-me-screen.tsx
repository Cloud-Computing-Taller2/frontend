import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { toast } from "@/components/ui/use-toast"
import {
  downloadFile,
  explorerKeys,
  ExplorerPage,
  getErrorMessage,
  SHARED_PATH_ITEM,
} from "@/features/explorer"

import { getSharedWithMe } from "./api"

import type { FileItem, FolderContents, NavTarget } from "@/features/explorer"
import { toExplorerItem } from "./adapters"

/** "Compartido conmigo": reusa el explorador con GET /shared-with-me */
export function SharedWithMeScreen() {
  const navigate = useNavigate()
  // Va bajo explorerKeys.all para que refreshExplorer también la recargue.
  const query = useQuery({
    queryKey: [...explorerKeys.all, "shared-with-me"],
    queryFn: getSharedWithMe,
  })

  const data = useMemo<FolderContents | undefined>(() => {
    if (!query.data) return undefined
    return {
      // No es una carpeta real: solo se puede abrir y descargar.
      folder: {
        id: "shared",
        name: SHARED_PATH_ITEM.name,
        parentId: null,
        permission: "read",
        isRoot: false,
      },
      path: [],
      items: query.data.flatMap((item) => {
        const converted = toExplorerItem(item)
        return converted ? [converted] : []
      }),
    }
  }, [query.data])

  const goTo = (next: NavTarget) => {
    switch (next.kind) {
      case "root":
        void navigate({ to: "/drive" })
        break
      case "shared":
        void navigate({ to: "/shared" })
        break
      case "folder":
        void navigate({
          to: "/folder/$folderId",
          params: { folderId: next.id },
        })
        break
    }
  }

  const openFile = (item: FileItem) => {
    downloadFile(item.id).catch((error: unknown) =>
      toast({
        variant: "destructive",
        title: "No se pudo descargar",
        description: getErrorMessage(error),
      }),
    )
  }

  return (
    <ExplorerPage
      data={data}
      status={query.isPending ? "loading" : query.isError ? "error" : "success"}
      errorMessage={query.isError ? getErrorMessage(query.error) : undefined}
      onRetry={() => void query.refetch()}
      onNavigate={goTo}
      onOpenFile={openFile}
      onDownload={(item) => downloadFile(item.id)}
    />
  )
}
