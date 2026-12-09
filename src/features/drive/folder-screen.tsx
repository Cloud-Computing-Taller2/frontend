import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ConnectedExplorer, useFolderContents } from "@/features/explorer"
import { ShareDialog } from "@/features/share"
import { UploadButton, UploadDropzone } from "@/features/upload"

import type { ExplorerItem, NavTarget } from "@/features/explorer"
import type { ShareTarget } from "@/features/share"

interface FolderScreenProps {
  /** Qué carpeta mostrar: "Mi unidad" o una carpeta por id. */
  target: NavTarget
}

/** Muestra una carpeta: explorador, botón de subir y zona de arrastre. */
export function FolderScreen({ target }: FolderScreenProps) {
  const navigate = useNavigate()
  // Es la misma consulta que usa ConnectedExplorer: no se pide dos veces.
  const { data } = useFolderContents(target)

  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null)
  const [shareOpen, setShareOpen] = useState(false)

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

  const openShare = (item: ExplorerItem) => {
    setShareTarget({ type: item.type, id: item.id, name: item.name })
    setShareOpen(true)
    return Promise.resolve()
  }
  const canUpload = data !== undefined && data.folder.permission !== "read"

  return (
    <>
      <UploadDropzone folderId={data?.folder.id ?? ""} enabled={canUpload}>
        <ConnectedExplorer
          target={target}
          onNavigate={goTo}
          onShare={openShare}
          toolbarActions={
            canUpload && <UploadButton folderId={data.folder.id} />
          }
        />
      </UploadDropzone>
      <ShareDialog
        target={shareTarget}
        open={shareOpen}
        onOpenChange={setShareOpen}
      />
    </>
  )
}
