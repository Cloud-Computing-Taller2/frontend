import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

import type { NavPathItem, NavTarget } from "../types"

interface ExplorerBreadcrumbsProps {
  /** Ruta de navegación hasta la carpeta padre (FolderContents.path). */
  path: NavPathItem[]
  /** Nombre de la carpeta actual, que se muestra al final. */
  currentName: string
  onNavigate: (target: NavTarget) => void
  className?: string
}

function targetKey(target: NavTarget): string {
  return target.kind === "folder" ? `folder-${target.id}` : target.kind
}

/**
 * Ruta de navegación: "Mi unidad › Documentos › Contratos" o
 * "Compartido conmigo › Contratos". La carpeta actual no es clicable.
 */
export function ExplorerBreadcrumbs({
  path,
  currentName,
  onNavigate,
  className,
}: ExplorerBreadcrumbsProps) {
  return (
    <nav aria-label="Ruta de navegación" className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-lg">
        {path.map((item) => (
          <li
            key={targetKey(item.target)}
            className="flex min-w-0 items-center"
          >
            <button
              type="button"
              onClick={() => onNavigate(item.target)}
              className="max-w-48 truncate rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.name}
            </button>
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          </li>
        ))}
        <li className="min-w-0">
          <span
            aria-current="page"
            className="block max-w-64 truncate px-2 py-1 font-medium"
          >
            {currentName}
          </span>
        </li>
      </ol>
    </nav>
  )
}
