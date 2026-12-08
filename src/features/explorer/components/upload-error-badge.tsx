import { CircleAlert } from "lucide-react"

import { cn } from "@/lib/utils"

interface UploadErrorBadgeProps {
  className?: string
}

/** Marca de un archivo cuya subida falló. Solo se puede eliminar. */
export function UploadErrorBadge({ className }: UploadErrorBadgeProps) {
  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium text-destructive",
        className,
      )}
    >
      <CircleAlert aria-hidden className="size-3.5" />
      Error al subir
    </span>
  )
}
