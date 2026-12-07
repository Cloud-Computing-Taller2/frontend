import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

import type { Breadcrumb, CurrentFolder, FolderId } from "../types"

interface ExplorerBreadcrumbsProps {
  /** Ancestros de la carpeta actual, desde "Mi unidad". */
  breadcrumbs: Breadcrumb[]
  current: Pick<CurrentFolder, "id" | "name">
  onNavigate: (folderId: FolderId) => void
  className?: string
}

/** Migas de pan: "Mi unidad › Documentos › Contratos". La última no es clicable. */
export function ExplorerBreadcrumbs({
  breadcrumbs,
  current,
  onNavigate,
  className,
}: ExplorerBreadcrumbsProps) {
  return (
    <nav aria-label="Ruta de la carpeta" className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1 text-lg">
        {breadcrumbs.map((crumb) => (
          <li key={crumb.id ?? "root"} className="flex min-w-0 items-center">
            <button
              type="button"
              onClick={() => onNavigate(crumb.id)}
              className="max-w-48 truncate rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {crumb.name}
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
            {current.name}
          </span>
        </li>
      </ol>
    </nav>
  )
}
