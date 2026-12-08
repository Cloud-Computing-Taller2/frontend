import { Clock, LoaderCircle } from "lucide-react"

import { cn } from "@/lib/utils"

interface UploadingIndicatorProps {
  status: "queued" | "uploading"
  className?: string
}

/** Indica que un archivo está en cola o subiendo. */
export function UploadingIndicator({
  status,
  className,
}: UploadingIndicatorProps) {
  const uploading = status === "uploading"
  const Icon = uploading ? LoaderCircle : Clock

  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1 text-xs text-muted-foreground",
        className,
      )}
    >
      <Icon
        aria-hidden
        className={cn("size-3.5", uploading && "animate-spin")}
      />
      {uploading ? "Subiendo…" : "En cola"}
    </span>
  )
}
