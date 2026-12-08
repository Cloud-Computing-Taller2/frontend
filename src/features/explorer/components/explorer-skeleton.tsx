import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import type { ExplorerView } from "./explorer-toolbar"

interface ExplorerSkeletonProps {
  view: ExplorerView
  /** Cantidad de elementos de relleno. */
  count?: number
  className?: string
}

/** Estado de carga con la misma forma que la vista elegida. */
export function ExplorerSkeleton({
  view,
  count = 8,
  className,
}: ExplorerSkeletonProps) {
  const placeholders = Array.from({ length: count }, (_, i) => i)

  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">Cargando contenido de la carpeta…</span>

      {view === "list" ? (
        <div aria-hidden className="divide-y rounded-md border">
          {placeholders.map((i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3">
              <Skeleton className="size-5 shrink-0 rounded" />
              <Skeleton
                className={cn("h-4", i % 3 === 0 ? "w-1/3" : "w-1/4")}
              />
              <Skeleton className="ml-auto hidden h-4 w-20 sm:block" />
              <Skeleton className="hidden h-4 w-16 md:block" />
              <Skeleton className="h-4 w-14" />
            </div>
          ))}
        </div>
      ) : (
        <div
          aria-hidden
          className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3"
        >
          {placeholders.map((i) => (
            <div key={i} className="space-y-3 rounded-lg border p-3">
              <Skeleton className="aspect-[4/3] w-full rounded-md" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
