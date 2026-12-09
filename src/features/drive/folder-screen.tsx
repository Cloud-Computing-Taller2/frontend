import { useNavigate } from "@tanstack/react-router"

import { toast } from "@/components/ui/use-toast"
import { ExplorerPage } from "@/features/explorer"
import { UploadButton, UploadDropzone } from "@/features/upload"
import { api } from "@/lib/api"

import type { UseQueryResult } from "@tanstack/react-query"
import type {
  ApiDownload,
  FileItem,
  FolderContents,
  NavTarget,
} from "@/features/explorer"

interface FolderScreenProps {
  query: UseQueryResult<FolderContents>
}

/** Muestra una carpeta: explorador, botón de subir y zona de arrastre */
export function FolderScreen({ query }: FolderScreenProps) {
  const navigate = useNavigate()
  const { data, status, error, refetch } = query

  const goTo = (target: NavTarget) => {
    switch (target.kind) {
      case "root":
        void navigate({ to: "/drive" })
        break
      case "shared":
        void navigate({ to: "/shared" })
        break
      case "folder":
        void navigate({
          to: "/folder/$folderId",
          params: { folderId: target.id },
        })
        break
    }
  }

  // pide la URL firmada y la abre: el navegador descarga el archivo
  const download = async (item: FileItem) => {
    const { data: result } = await api.get<ApiDownload>(
      `/files/${item.id}/download`,
    )
    window.location.assign(result.url)
  }

  const canUpload = data !== undefined && data.folder.permission !== "read"

  return (
    <UploadDropzone folderId={data?.folder.id ?? ""} enabled={canUpload}>
      <div className="space-y-4">
        {canUpload && <UploadButton folderId={data.folder.id} />}
        <ExplorerPage
          data={data}
          status={status === "pending" ? "loading" : status}
          errorMessage={error?.message}
          onRetry={() => void refetch()}
          onNavigate={goTo}
          onOpenFile={(item) => {
            download(item).catch((e: Error) =>
              toast({
                variant: "destructive",
                title: "No se pudo abrir",
                description: e.message,
              }),
            )
          }}
          onDownload={download}
        />
      </div>
    </UploadDropzone>
  )
}
