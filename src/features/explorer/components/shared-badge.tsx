import { Users } from "lucide-react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface SharedBadgeProps {
  /** Si no viene (la API no lo informa), no se muestra nada. */
  shared?: boolean
  className?: string
}

/** Ícono pequeño que indica que el elemento está compartido. */
export function SharedBadge({ shared, className }: SharedBadgeProps) {
  if (!shared) return null

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex shrink-0 items-center text-muted-foreground",
            className,
          )}
        >
          <Users aria-hidden className="size-4" />
          <span className="sr-only">Compartido</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>Compartido</TooltipContent>
    </Tooltip>
  )
}
