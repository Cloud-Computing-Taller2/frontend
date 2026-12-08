import { CircleAlert, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ExplorerErrorProps {
  title?: string
  message?: string
  /** Si se entrega, muestra el botón "Reintentar". */
  onRetry?: () => void
  className?: string
}

/** Mensaje de error al cargar una carpeta. */
export function ExplorerError({
  title = "No se pudo cargar la carpeta",
  message = "Revisa tu conexión e inténtalo de nuevo.",
  onRetry,
  className,
}: ExplorerErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-md border border-destructive/40 px-6 py-16 text-center",
        className,
      )}
    >
      <CircleAlert aria-hidden className="size-12 text-destructive" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw aria-hidden className="mr-2 size-4" />
          Reintentar
        </Button>
      )}
    </div>
  )
}
