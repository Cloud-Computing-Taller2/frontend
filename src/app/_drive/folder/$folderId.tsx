import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { FolderScreen } from "@/features/drive/folder-screen"
import { folderQuery } from "@/features/drive/queries"

export const Route = createFileRoute("/_drive/folder/$folderId")({
  component: FolderPage,
})

function FolderPage() {
  const { folderId } = Route.useParams()
  const query = useQuery(folderQuery(folderId))
  return <FolderScreen query={query} />
}
