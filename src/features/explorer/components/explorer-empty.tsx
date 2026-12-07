import { FolderOpen } from "lucide-react"

import { cn } from "@/lib/utils"

interface ExplorerEmptyProps {
  /** Si el usuario puede agregar contenido (permiso owner o edit). */
  canCreate?: boolean
  className?: string
}

/** Mensaje para una carpeta sin elementos visibles. */
export function ExplorerEmpty({
  canCreate = false,
  className,
}: ExplorerEmptyProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-md border border-dashed px-6 py-16 text-center",
        className,
      )}
    >
      <FolderOpen aria-hidden className="size-12 text-muted-foreground/60" />
      <div className="space-y-1">
        <p className="font-medium">Esta carpeta está vacía</p>
        <p className="text-sm text-muted-foreground">
          {canCreate
            ? "Crea una carpeta o sube archivos para empezar."
            : "Todavía no hay archivos aquí."}
        </p>
      </div>
    </div>
  )
}
