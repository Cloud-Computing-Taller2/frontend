import { createContext, useContext } from "react"

import type { UploadItem } from "./uploads-reducer"

export interface UploadsContextValue {
  items: UploadItem[]
  addFiles: (files: Iterable<File>, folderId: string) => void
  cancel: (localId: string) => void
  /** Quita una fila terminada del panel. */
  dismiss: (localId: string) => void
  /** Quita todas las filas terminadas. */
  clearFinished: () => void
}

export const UploadsContext = createContext<UploadsContextValue | null>(null)

export function useUploads(): UploadsContextValue {
  const value = useContext(UploadsContext)
  if (!value) {
    throw new Error("useUploads debe usarse dentro de <UploadsProvider>")
  }
  return value
}
