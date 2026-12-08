import { useCallback, useState } from "react"

import { getErrorMessage } from "../utils/api-errors"

/**
 * Estado de una acción async de un diálogo: si está en curso y el mensaje
 * de error que hay que mostrar (el de la API, o uno genérico).
 */
export function usePendingAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Ejecuta la acción. Devuelve true si terminó bien. */
  const run = useCallback(async (action: () => Promise<void>) => {
    setPending(true)
    setError(null)
    try {
      await action()
      return true
    } catch (caught) {
      setError(getErrorMessage(caught))
      return false
    } finally {
      setPending(false)
    }
  }, [])

  return { pending, error, setError, run }
}
