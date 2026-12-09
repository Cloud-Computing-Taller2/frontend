import { useNavigate } from "@tanstack/react-router"

import { ConnectedExplorer, useFolderContents } from "@/features/explorer"
import { UploadButton, UploadDropzone } from "@/features/upload"

import type { NavTarget } from "@/features/explorer"

interface FolderScreenProps {
  /** Qué carpeta mostrar: "Mi unidad" o una carpeta por id. */
  target: NavTarget
}

/** Muestra una carpeta: explorador, botón de subir y zona de arrastre. */
export function FolderScreen({ target }: FolderScreenProps) {
  const navigate = useNavigate()
  // Es la misma consulta que usa ConnectedExplorer: no se pide dos veces.
  const { data } = useFolderContents(target)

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

  const canUpload = data !== undefined && data.folder.permission !== "read"

  return (
    <UploadDropzone folderId={data?.folder.id ?? ""} enabled={canUpload}>
      <div className="space-y-4">
        {canUpload && <UploadButton folderId={data.folder.id} />}
        <ConnectedExplorer target={target} onNavigate={goTo} />
      </div>
    </UploadDropzone>
  )
}
