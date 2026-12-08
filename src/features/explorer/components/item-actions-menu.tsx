import { useRef } from "react"
import {
  Download,
  EllipsisVertical,
  FolderOpen,
  Pencil,
  Trash2,
  UserPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import type { LucideIcon } from "lucide-react"
import type { ReactElement, ReactNode, RefObject } from "react"
import type { ExplorerItem } from "../types"
import type { ItemAction } from "../utils/item-actions"

/**
 * Elige una acción sobre un elemento. returnFocusTo es el botón "⋮" de ese
 * elemento, para devolverle el foco si la acción abre un diálogo.
 */
export type ItemActionHandler = (
  item: ExplorerItem,
  action: ItemAction,
  returnFocusTo: HTMLElement | null,
) => void

const ACTION_META: Record<
  ItemAction,
  {
    label: string
    icon: LucideIcon
    destructive?: boolean
    /** Abre un diálogo, que se encarga de devolver el foco al cerrarse. */
    opensDialog?: boolean
  }
> = {
  open: { label: "Abrir", icon: FolderOpen },
  download: { label: "Descargar", icon: Download },
  rename: { label: "Renombrar", icon: Pencil, opensDialog: true },
  share: { label: "Compartir", icon: UserPlus },
  delete: {
    label: "Eliminar",
    icon: Trash2,
    destructive: true,
    opensDialog: true,
  },
}

/**
 * Al cerrarse, un menú devuelve el foco a su "⋮" y se lo quitaría al
 * diálogo recién abierto. Si la acción elegida abre un diálogo, se evita.
 */
function useMenuSelect(
  item: ExplorerItem,
  onAction: ItemActionHandler,
  triggerRef: RefObject<HTMLButtonElement | null>,
) {
  const skipFocus = useRef(false)

  const onSelect = (action: ItemAction) => {
    skipFocus.current = ACTION_META[action].opensDialog ?? false
    onAction(item, action, triggerRef.current)
  }

  const onCloseAutoFocus = (event: Event) => {
    if (skipFocus.current) event.preventDefault()
    skipFocus.current = false
  }

  return { onSelect, onCloseAutoFocus }
}

/**
 * Las opciones de los dos menús salen de la misma lista: el componente de
 * ítem y de separador es lo único que cambia entre "⋮" y clic derecho.
 */
function renderActionItems(
  actions: ItemAction[],
  onSelect: (action: ItemAction) => void,
  Item: typeof DropdownMenuItem | typeof ContextMenuItem,
  Separator: typeof DropdownMenuSeparator | typeof ContextMenuSeparator,
): ReactNode[] {
  return actions.flatMap((action, index) => {
    const { label, icon: Icon, destructive } = ACTION_META[action]
    const item = (
      <Item
        key={action}
        onSelect={() => onSelect(action)}
        className={cn(destructive && "text-destructive focus:text-destructive")}
      >
        <Icon aria-hidden className="mr-2 size-4" />
        {label}
      </Item>
    )
    // Eliminar va separado del resto.
    return destructive && index > 0
      ? [<Separator key={`${action}-separator`} />, item]
      : [item]
  })
}

interface ItemActionsMenuProps {
  item: ExplorerItem
  /** Acciones ya filtradas con getItemActions. Si no hay, no se muestra. */
  actions: ItemAction[]
  onAction: ItemActionHandler
  triggerRef: RefObject<HTMLButtonElement | null>
  className?: string
}

/** Botón "⋮" con el menú de acciones; se abre con Enter, Espacio o flechas. */
export function ItemActionsMenu({
  item,
  actions,
  onAction,
  triggerRef,
  className,
}: ItemActionsMenuProps) {
  const menu = useMenuSelect(item, onAction, triggerRef)
  if (actions.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon"
          className={cn("size-8 shrink-0", className)}
          aria-label={`Acciones para ${item.name}`}
        >
          <EllipsisVertical aria-hidden className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-44"
        onCloseAutoFocus={menu.onCloseAutoFocus}
      >
        {renderActionItems(
          actions,
          menu.onSelect,
          DropdownMenuItem,
          DropdownMenuSeparator,
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface ItemContextMenuProps {
  item: ExplorerItem
  actions: ItemAction[]
  onAction: ItemActionHandler
  /** El "⋮" del mismo elemento, que recibe el foco después. */
  triggerRef: RefObject<HTMLButtonElement | null>
  /** Un solo elemento (fila o tarjeta) que recibe el clic derecho. */
  children: ReactElement
}

/** El mismo menú de acciones al hacer clic derecho sobre el elemento. */
export function ItemContextMenu({
  item,
  actions,
  onAction,
  triggerRef,
  children,
}: ItemContextMenuProps) {
  const menu = useMenuSelect(item, onAction, triggerRef)
  if (actions.length === 0) return children

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent
        className="w-44"
        onCloseAutoFocus={menu.onCloseAutoFocus}
      >
        {renderActionItems(
          actions,
          menu.onSelect,
          ContextMenuItem,
          ContextMenuSeparator,
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}
