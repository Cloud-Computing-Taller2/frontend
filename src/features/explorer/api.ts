/**
 * Peticiones del explorador al backend (backend/src/folders y
 * backend/src/files). Usan el cliente `api` de "@/lib/api", que agrega el
 * token y convierte cualquier error en ApiRequestError: estas funciones
 * no capturan errores, los dejan pasar tal cual.
 */
import { api } from "@/lib/api"

import type {
  ApiDownload,
  ApiFileRecord,
  ApiFolderContents,
  ApiFolderRecord,
} from "./types"

const folderPath = (id: string) => `/folders/${encodeURIComponent(id)}`
const filePath = (id: string) => `/files/${encodeURIComponent(id)}`

/** GET /folders/root: contenido de "Mi unidad". */
export async function getRoot(): Promise<ApiFolderContents> {
  const { data } = await api.get<ApiFolderContents>("/folders/root")
  return data
}

/** GET /folders/:id/contents */
export async function getFolderContents(
  id: string,
): Promise<ApiFolderContents> {
  const { data } = await api.get<ApiFolderContents>(
    `${folderPath(id)}/contents`,
  )
  return data
}

/** POST /folders { name, parentId } */
export async function createFolder(
  name: string,
  parentId: string,
): Promise<ApiFolderRecord> {
  const { data } = await api.post<ApiFolderRecord>("/folders", {
    name,
    parentId,
  })
  return data
}

/** PATCH /folders/:id { name } */
export async function renameFolder(
  id: string,
  name: string,
): Promise<ApiFolderRecord> {
  const { data } = await api.patch<ApiFolderRecord>(folderPath(id), { name })
  return data
}

/** PATCH /files/:id { name } */
export async function renameFile(
  id: string,
  name: string,
): Promise<ApiFileRecord> {
  const { data } = await api.patch<ApiFileRecord>(filePath(id), { name })
  return data
}

/** DELETE /folders/:id (responde 204 sin cuerpo). */
export async function deleteFolder(id: string): Promise<void> {
  await api.delete(folderPath(id))
}

/** DELETE /files/:id (responde 204 sin cuerpo). */
export async function deleteFile(id: string): Promise<void> {
  await api.delete(filePath(id))
}

/**
 * GET /files/:id/download: URL firmada y temporal. Ya viene con
 * Content-Disposition "attachment", así que abrirla descarga el archivo.
 */
export async function getDownloadUrl(id: string): Promise<ApiDownload> {
  const { data } = await api.get<ApiDownload>(`${filePath(id)}/download`)
  return data
}
