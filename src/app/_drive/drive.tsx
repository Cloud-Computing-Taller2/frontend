import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { FolderScreen } from "@/features/drive/folder-screen"
import { rootFolderQuery } from "@/features/drive/queries"

export const Route = createFileRoute("/_drive/drive")({
  component: MyDrivePage,
})

function MyDrivePage() {
  const query = useQuery(rootFolderQuery)
  return <FolderScreen query={query} />
}
