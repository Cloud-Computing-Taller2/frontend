import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/_drive/shared")({
  component: SharedPage,
})

function SharedPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-lg font-medium">Compartido conmigo</h1>
      <p className="text-sm text-muted-foreground">Próximamenteeee</p>
    </div>
  )
}
