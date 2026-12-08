import { useQuery } from "@tanstack/react-query"

import { folderContentsQueryOptions } from "../queries"
import type { NavTarget } from "../types"

/**
 * Contenido de "Mi unidad" o de una carpeta, ya adaptado para la UI.
 * Con { kind: "shared" } la consulta no se ejecuta.
 */
export function useFolderContents(target: NavTarget) {
  return useQuery(folderContentsQueryOptions(target))
}
