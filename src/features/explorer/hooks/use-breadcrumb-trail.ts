import { useEffect, useMemo, useState } from "react"

import {
  getSessionStorage,
  nextTrail,
  readTrail,
  toBreadcrumbs,
  writeTrail,
} from "../utils/breadcrumb-trail"

import type { Breadcrumb } from "../types"
import type { TrailFolder } from "../utils/breadcrumb-trail"

/**
 * Migas de pan de la carpeta actual, armadas con el recorrido de navegación
 * y guardadas en sessionStorage. Devuelve los ancestros (sin la carpeta
 * actual). Mientras `folder` sea undefined (cargando) conserva el recorrido.
 */
export function useBreadcrumbTrail(
  folder: TrailFolder | undefined,
): Breadcrumb[] {
  const [trail, setTrail] = useState(() => readTrail(getSessionStorage()))
  const [lastKey, setLastKey] = useState<string | null>(null)

  // Se ajusta el estado durante el render (patrón recomendado por React para
  // derivar de props) para que las migas no muestren un frame desfasado.
  const key = folder ? `${folder.id}\u0000${folder.name}` : null
  if (folder && key !== lastKey) {
    setLastKey(key)
    setTrail(nextTrail(trail, folder))
  }

  useEffect(() => {
    writeTrail(trail, getSessionStorage())
  }, [trail])

  return useMemo(() => toBreadcrumbs(trail), [trail])
}
