/**
 * Claves y opciones de TanStack Query del explorador. Todas las claves
 * empiezan con ["explorer"], así una sola invalidación refresca "Mi
 * unidad" (que se pide sin id) y cualquier carpeta en caché.
 */
import type { QueryClient } from "@tanstack/react-query"

import { ApiRequestError } from "@/lib/api"

import { fromFolderContents } from "./adapters"
import {
  deleteFile,
  deleteFolder,
  getFolderContents,
  getRoot,
  renameFile,
  renameFolder,
} from "./api"
import type { ExplorerItem, FolderContents, NavTarget } from "./types"

export const explorerKeys = {
  all: ["explorer"] as const,
  contents: (target: NavTarget) =>
    target.kind === "folder"
      ? (["explorer", "contents", "folder", target.id] as const)
      : (["explorer", "contents", target.kind] as const),
}

/**
 * Pide el contenido de un destino: getRoot para "Mi unidad" y
 * getFolderContents para una carpeta, ya adaptado al modelo de la UI.
 * "Compartido conmigo" no se pide aquí (es pantalla de otro módulo).
 */
export async function fetchFolderContents(
  target: NavTarget,
): Promise<FolderContents> {
  switch (target.kind) {
    case "root":
      return fromFolderContents(await getRoot())
    case "folder":
      return fromFolderContents(await getFolderContents(target.id))
    case "shared":
      throw new Error(
        "«Compartido conmigo» no se consulta desde el explorador.",
      )
  }
}

/** Máximo de reintentos al cargar el contenido de una carpeta. */
export const MAX_CONTENTS_RETRIES = 2

/**
 * Solo vale la pena reintentar si el error puede ser pasajero: sin
 * respuesta (red) o un 5xx. Un 4xx (no existe, sin acceso, id inválido)
 * daría lo mismo, y cualquier otro error no viene de la API.
 * failureCount es 0 en la primera falla.
 */
export function shouldRetryContents(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= MAX_CONTENTS_RETRIES) return false
  if (!(error instanceof ApiRequestError)) return false
  return error.status === null || error.status >= 500
}

/** Opciones para useQuery; en "shared" la consulta queda desactivada. */
export function folderContentsQueryOptions(target: NavTarget) {
  return {
    queryKey: explorerKeys.contents(target),
    queryFn: () => fetchFolderContents(target),
    enabled: target.kind !== "shared",
    retry: shouldRetryContents,
  }
}

/**
 * Marca como obsoletas todas las consultas del explorador y vuelve a pedir
 * las que están en pantalla. La promesa termina cuando esas consultas ya
 * se refrescaron. Pásala, por ejemplo, al onUploadReady del módulo de
 * carga.
 */
export function refreshExplorer(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: explorerKeys.all })
}

/** Renombra una carpeta o un archivo según su tipo. */
export async function renameItem(
  item: ExplorerItem,
  name: string,
): Promise<void> {
  if (item.type === "folder") await renameFolder(item.id, name)
  else await renameFile(item.id, name)
}

/** Elimina una carpeta (con todo su contenido) o un archivo. */
export async function deleteItem(item: ExplorerItem): Promise<void> {
  if (item.type === "folder") await deleteFolder(item.id)
  else await deleteFile(item.id)
}
