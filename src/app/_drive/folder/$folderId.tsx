import { createFileRoute } from "@tanstack/react-router"

import { FolderScreen } from "@/features/drive/folder-screen"

export const Route = createFileRoute("/_drive/folder/$folderId")({
  component: FolderPage,
})

function FolderPage() {
  const { folderId } = Route.useParams()
  return <FolderScreen target={{ kind: "folder", id: folderId }} />
}
