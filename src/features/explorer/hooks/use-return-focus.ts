import { useCallback, useRef } from "react"

import type { RefObject } from "react"

/**
 * Devuelve el foco al elemento que abrió un diálogo controlado (sin
 * DialogTrigger, Radix no sabe adónde volver). Llama a capture() al abrir
 * y pasa onCloseAutoFocus al contenido del diálogo.
 *
 * fallbackRef recibe el foco si ese elemento ya no existe (por ejemplo, el
 * "⋮" de un elemento que se acaba de eliminar).
 */
export function useReturnFocus(fallbackRef?: RefObject<HTMLElement | null>) {
  const target = useRef<HTMLElement | null>(null)

  /** Guarda el elemento dado o, si no viene, el que tiene el foco. */
  const capture = useCallback((element?: Element | null) => {
    const el = element ?? document.activeElement
    target.current = el instanceof HTMLElement ? el : null
  }, [])

  /**
   * Olvida el elemento guardado, para que el foco vaya al de respaldo
   * (por ejemplo, tras eliminar, aunque el "⋮" aún no haya desaparecido).
   */
  const clear = useCallback(() => {
    target.current = null
  }, [])

  const onCloseAutoFocus = useCallback(
    (event: Event) => {
      const el = target.current
      target.current = null
      const fallback = fallbackRef?.current
      if (el?.isConnected) {
        event.preventDefault()
        el.focus()
      } else if (fallback?.isConnected) {
        event.preventDefault()
        fallback.focus()
      }
      // Si no hay ninguno, queda el comportamiento por defecto de Radix.
    },
    [fallbackRef],
  )

  return { capture, clear, onCloseAutoFocus }
}
