import { createFileRoute } from "@tanstack/react-router"

import { SharedWithMeScreen } from "@/features/share"

export const Route = createFileRoute("/_drive/shared")({
  component: SharedWithMeScreen,
})
