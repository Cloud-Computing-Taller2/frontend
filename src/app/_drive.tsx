import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, Outlet } from "@tanstack/react-router"
import { HardDrive, Users } from "lucide-react"

import { FOLDERS_KEY } from "@/features/drive/queries"
import { UploadPanel, UploadsProvider } from "@/features/upload"

export const Route = createFileRoute("/_drive")({
  component: DriveLayout,
})

const navLinkClass =
  "flex items-center gap-3 rounded-full px-4 py-2 text-sm transition-colors hover:bg-accent"

function DriveLayout() {
  const queryClient = useQueryClient()

  return (
    // cuando se sube un archivo, invalida la clave base de las carpetas para refrescar la vista
    <UploadsProvider
      onUploadReady={() =>
        void queryClient.invalidateQueries({ queryKey: FOLDERS_KEY })
      }
    >
      <div className="flex h-dvh flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <HardDrive aria-hidden className="size-6 text-primary" />
          <span className="text-lg font-medium">Drive</span>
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
