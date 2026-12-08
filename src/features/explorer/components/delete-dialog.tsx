import { useEffect, useRef } from "react"
import { LoaderCircle } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

import { usePendingAction } from "../hooks/use-pending-action"

import type { ExplorerItem } from "../types"

interface DeleteDialogProps {
  /** Elemento a eliminar; se mantiene mientras el diálogo se anima al cerrarse. */
  item: ExplorerItem
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * Si la promesa se rechaza, el diálogo muestra el mensaje del error y
   * queda abierto.
   */
  onConfirm: () => Promise<void>
  /** Para devolver el foco a quien abrió el diálogo (ver useReturnFocus). */
  onCloseAutoFocus?: (event: Event) => void
}

/**
 * Confirmación para eliminar. En carpetas advierte que se borra todo su
 * contenido. El foco inicial queda en "Cancelar" (lo hace AlertDialog).
 */
export function DeleteDialog({
  item,
  open,
  onOpenChange,
  onConfirm,
  onCloseAutoFocus,
}: DeleteDialogProps) {
  // Igual que en NameDialog: ignora el "cierre" falso de StrictMode.
  const openRef = useRef(open)
  openRef.current = open
  const pendingRef = useRef(false)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // Mientras espera no se cierra, para no perder el resultado.
        if (!next && pendingRef.current) return
        onOpenChange(next)
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (openRef.current) {
            event.preventDefault()
            return
          }
          onCloseAutoFocus?.(event)
        }}
      >
        <DeleteForm
          item={item}
          onConfirm={onConfirm}
          onPendingChange={(pending) => {
            pendingRef.current = pending
          }}
          onDone={() => onOpenChange(false)}
        />
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface DeleteFormProps {
  item: ExplorerItem
  onConfirm: () => Promise<void>
  onPendingChange: (pending: boolean) => void
  onDone: () => void
}

/** Se monta en cada apertura, así el error parte de cero. */
function DeleteForm({
  item,
  onConfirm,
  onPendingChange,
  onDone,
}: DeleteFormProps) {
  const { pending, error, run } = usePendingAction()

  useEffect(() => onPendingChange(pending), [pending, onPendingChange])

  const isFolder = item.type === "folder"

  const handleConfirm = async () => {
    if (pending) return
    const ok = await run(onConfirm)
    if (ok) onDone()
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {isFolder ? "¿Eliminar la carpeta?" : "¿Eliminar el archivo?"}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {isFolder ? (
            <>
              Se eliminará «{item.name}» y <strong>todo su contenido</strong>:
              subcarpetas y archivos. Esta acción no se puede deshacer.
            </>
          ) : (
            <>Se eliminará «{item.name}». Esta acción no se puede deshacer.</>
          )}
        </AlertDialogDescription>
      </AlertDialogHeader>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
        {/* Button y no AlertDialogAction: este cerraría antes de saber si
            la eliminación funcionó. */}
        <Button
          variant="destructive"
          onClick={handleConfirm}
          disabled={pending}
          aria-busy={pending}
        >
          {pending && (
            <LoaderCircle aria-hidden className="mr-2 size-4 animate-spin" />
          )}
          {pending ? "Eliminando…" : "Eliminar"}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
