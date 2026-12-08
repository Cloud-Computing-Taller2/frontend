import { queryOptions } from "@tanstack/react-query"

import { fromFolderContents } from "@/features/explorer"
import { api } from "@/lib/api"

import type { ApiFolderContents } from "@/features/explorer"

/** clave base: invalidarla refresca cualquier carpeta en pantalla */
export const FOLDERS_KEY = ["folders"] as const

/** Contenido de "Mi unidad" (GET /folders/root) */
export const rootFolderQuery = queryOptions({
  queryKey: [...FOLDERS_KEY, "root"],
  queryFn: async () => {
    const { data } = await api.get<ApiFolderContents>("/folders/root")
    return fromFolderContents(data)
  },
  retry: false,
})

/** Contenido de una carpeta (GET /folders/:id/contents) */
export function folderQuery(folderId: string) {
  return queryOptions({
    queryKey: [...FOLDERS_KEY, folderId],
    queryFn: async () => {
      const { data } = await api.get<ApiFolderContents>(
        `/folders/${folderId}/contents`,
      )
      return fromFolderContents(data)
    },
    retry: false,
  })
}
