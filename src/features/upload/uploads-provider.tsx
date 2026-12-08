import { useEffect, useMemo, useReducer, useRef, type ReactNode } from "react"

import {
  createUploadManager,
  type UploadApi,
  type UploadManager,
} from "./upload-manager"
import { UploadsContext, type UploadsContextValue } from "./uploads-context"
import { uploadsReducer } from "./uploads-reducer"

interface UploadsProviderProps {
  children: ReactNode
  /**
   * Se llama cuando una carga queda lista. Quien monta el provider pasa
   * aquí la función del explorador que refresca la carpeta
   * (refrescarCarpeta() en el documento), así este módulo no depende de
   * cómo F pide los datos.
   */
  onUploadReady?: (folderId: string) => void
  /** Solo para desarrollo: reemplaza la API real por una simulada. */
  api?: UploadApi
}

/** Va una sola vez, alrededor del layout, para que las cargas sigan al navegar. */
export function UploadsProvider({
  children,
  onUploadReady,
  api,
}: UploadsProviderProps) {
  const [items, dispatch] = useReducer(uploadsReducer, [])
  // Ref para usar siempre la función más reciente sin recrear el manager.
  const onReadyRef = useRef(onUploadReady)
  onReadyRef.current = onUploadReady

  const managerRef = useRef<UploadManager | null>(null)
  if (!managerRef.current) {
    managerRef.current = createUploadManager({
      dispatch,
      api,
      onReady: (folderId) => onReadyRef.current?.(folderId),
    })
  }

  useEffect(() => {
    const manager = managerRef.current
    return () => manager?.dispose()
  }, [])

  const value = useMemo<UploadsContextValue>(() => {
    const manager = managerRef.current as UploadManager
    return {
      items,
      addFiles: manager.addFiles,
      cancel: (localId) => void manager.cancel(localId),
      dismiss: (localId) => dispatch({ type: "dismissed", localId }),
      clearFinished: () => dispatch({ type: "clearedFinished" }),
    }
  }, [items])

  return (
    <UploadsContext.Provider value={value}>{children}</UploadsContext.Provider>
  )
}
