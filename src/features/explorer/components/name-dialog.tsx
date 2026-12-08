import { useEffect, useId, useRef, useState } from "react"
import { LoaderCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { usePendingAction } from "../hooks/use-pending-action"
import { validateName } from "../utils/validate-name"

import type { FormEvent, RefObject } from "react"

export interface NameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  /** Texto del botón de confirmar y el que muestra mientras espera. */
  submitLabel: string
  pendingLabel: string
  initialValue?: string
  /**
   * Al abrir se selecciona el texto hasta esta posición (p. ej. el nombre
   * sin la extensión). Si no viene, se selecciona todo.
   */
  selectionEnd?: number
  /** Validación extra después de validateName (p. ej. la extensión). */
  validate?: (name: string) => string | null
  /**
   * Recibe el nombre sin espacios en los extremos. Si la promesa se rechaza,
   * el diálogo muestra el mensaje del error y queda abierto.
   */
  onSubmit: (name: string) => Promise<void>
  /** Para devolver el foco a quien abrió el diálogo (ver useReturnFocus). */
  onCloseAutoFocus?: (event: Event) => void
}

/** Diálogo con un campo de nombre, para crear carpetas y renombrar. */
export function NameDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  pendingLabel,
  initialValue = "",
  selectionEnd,
  validate,
  onSubmit,
  onCloseAutoFocus,
}: NameDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  // Mientras espera la respuesta no se cierra (Esc, clic fuera o la X),
  // para no perder el resultado ni el mensaje de error.
  const pendingRef = useRef(false)
  // En desarrollo, React.StrictMode monta, desmonta y vuelve a montar el
  // contenido, y Radix dispara onCloseAutoFocus con el diálogo aún abierto.
  // Ese "cierre" falso movería el foco al "⋮" y gastaría el elemento al que
  // hay que volver. Solo se atiende si de verdad se cerró.
  const openRef = useRef(open)
  openRef.current = open

  // Selección inicial (todo, o el nombre sin la extensión). Al elegir la
  // acción con el mouse, Radix abre el diálogo con el menú todavía abierto;
  // cuando el overlay tapa el ítem, el menú se enfoca a sí mismo
  // (pointerleave) y la trampa de foco del diálogo devuelve el foco al
  // campo con select(), que selecciona todo. Para no depender del orden de
  // esos eventos, cada vez que el campo recibe el foco se vuelve a aplicar
  // la selección inicial, hasta que el usuario escriba o mueva el cursor.
  const keepSelectionRef = useRef(true)

  const applySelection = () => {
    const input = inputRef.current
    if (!input || !keepSelectionRef.current) return
    if (selectionEnd === undefined) input.select()
    else input.setSelectionRange(0, selectionEnd)
  }

  const initialSelection: InitialSelection = {
    // Después del select() de Radix, que corre justo tras el foco.
    onFocus: () => requestAnimationFrame(applySelection),
    stop: () => {
      keepSelectionRef.current = false
    },
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && pendingRef.current) return
        onOpenChange(next)
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          keepSelectionRef.current = true
          inputRef.current?.focus()
          applySelection()
        }}
        onCloseAutoFocus={(event) => {
          if (openRef.current) {
            event.preventDefault()
            return
          }
          onCloseAutoFocus?.(event)
        }}
      >
        {/* Se monta en cada apertura, así el campo y el error parten de cero. */}
        <NameForm
          inputRef={inputRef}
          title={title}
          description={description}
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          initialValue={initialValue}
          validate={validate}
          initialSelection={initialSelection}
          onSubmit={onSubmit}
          onPendingChange={(pending) => {
            pendingRef.current = pending
          }}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

interface InitialSelection {
  /** El campo recibió el foco: reaplica la selección inicial. */
  onFocus: () => void
  /** El usuario escribió o movió el cursor: ya no se toca la selección. */
  stop: () => void
}

interface NameFormProps extends Pick<
  NameDialogProps,
  | "title"
  | "description"
  | "submitLabel"
  | "pendingLabel"
  | "initialValue"
  | "validate"
  | "onSubmit"
> {
  inputRef: RefObject<HTMLInputElement | null>
  initialSelection: InitialSelection
  onPendingChange: (pending: boolean) => void
  onDone: () => void
}

function NameForm({
  inputRef,
  title,
  description,
  submitLabel,
  pendingLabel,
  initialValue = "",
  validate,
  initialSelection,
  onSubmit,
  onPendingChange,
  onDone,
}: NameFormProps) {
  const [value, setValue] = useState(initialValue)
  const { pending, error, setError, run } = usePendingAction()
  const inputId = useId()
  const errorId = useId()

  useEffect(() => onPendingChange(pending), [pending, onPendingChange])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (pending) return

    const invalid = validateName(value) ?? validate?.(value) ?? null
    if (invalid) {
      setError(invalid)
      inputRef.current?.focus()
      return
    }

    const ok = await run(() => onSubmit(value.trim()))
    if (ok) onDone()
    else inputRef.current?.focus()
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <Label htmlFor={inputId}>Nombre</Label>
        <Input
          ref={inputRef}
          id={inputId}
          value={value}
          onFocus={initialSelection.onFocus}
          onKeyDown={initialSelection.stop}
          onMouseDown={initialSelection.stop}
          onChange={(event) => {
            initialSelection.stop()
            setValue(event.target.value)
            if (error) setError(null)
          }}
          readOnly={pending}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={pending}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending && (
            <LoaderCircle aria-hidden className="mr-2 size-4 animate-spin" />
          )}
          {pending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
