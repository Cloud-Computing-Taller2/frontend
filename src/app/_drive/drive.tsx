import { createFileRoute } from "@tanstack/react-router"

import { FolderScreen } from "@/features/drive/folder-screen"

export const Route = createFileRoute("/_drive/drive")({
  component: MyDrivePage,
})

function MyDrivePage() {
  return <FolderScreen target={{ kind: "root" }} />
}
