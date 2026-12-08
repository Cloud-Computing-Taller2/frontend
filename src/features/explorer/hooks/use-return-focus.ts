import { useCallback, useRef } from "react"

/**
 * Devuelve el foco al elemento que abrió un diálogo controlado (sin
 * DialogTrigger, Radix no sabe adónde volver). Llama a capture() al abrir
 * y pasa onCloseAutoFocus al contenido del diálogo.
 */
export function useReturnFocus() {
  const target = useRef<HTMLElement | null>(null)

  /** Guarda el elemento dado o, si no viene, el que tiene el foco. */
  const capture = useCallback((element?: Element | null) => {
    const el = element ?? document.activeElement
    target.current = el instanceof HTMLElement ? el : null
  }, [])

  const onCloseAutoFocus = useCallback((event: Event) => {
    const el = target.current
    target.current = null
    // Si el elemento ya no existe (p. ej. se eliminó), deja el comportamiento
    // por defecto.
    if (el?.isConnected) {
      event.preventDefault()
      el.focus()
    }
  }, [])

  return { capture, onCloseAutoFocus }
}
