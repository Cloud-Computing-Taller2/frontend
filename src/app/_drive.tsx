import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router"
import { HardDrive, LogOut, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth"
import { refreshExplorer } from "@/features/explorer"
import { UploadPanel, UploadsProvider } from "@/features/upload"
import { tokenStorage } from "@/lib/api"

export const Route = createFileRoute("/_drive")({
  // Sin sesión no se entra al Drive: se manda al login.
  beforeLoad: () => {
    if (!tokenStorage.get()) throw redirect({ to: "/login" })
  },
  component: DriveLayout,
})

const navLinkClass =
  "flex items-center gap-3 rounded-full px-4 py-2 text-sm transition-colors hover:bg-accent"

function DriveLayout() {
  const queryClient = useQueryClient()
  const { user, logout } = useAuth()

  return (
    // Cuando una subida termina (lista, con error o cancelada), refresca las carpetas
    <UploadsProvider onUploadSettled={() => void refreshExplorer(queryClient)}>
      <div className="flex h-dvh flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <HardDrive aria-hidden className="size-6 text-primary" />
          <span className="text-lg font-medium">Drive</span>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {user?.username}
            </span>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut aria-hidden className="size-4" />
              Cerrar sesión
            </Button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <nav
            aria-label="Secciones"
            className="w-56 shrink-0 space-y-1 border-r p-3"
          >
            <Link
              to="/drive"
              className={navLinkClass}
              activeProps={{ className: "bg-accent font-medium" }}
            >
              <HardDrive aria-hidden className="size-4" />
              Mi unidad
            </Link>
            <Link
              to="/shared"
              className={navLinkClass}
              activeProps={{ className: "bg-accent font-medium" }}
            >
              <Users aria-hidden className="size-4" />
              Compartido conmigo
            </Link>
          </nav>

          <main className="min-w-0 flex-1 overflow-y-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>

      <UploadPanel />
    </UploadsProvider>
  )
}
