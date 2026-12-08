import { api } from "@/lib/api"

import type { CancelUploadResponse, UploadView } from "./types"

export interface UploadFileOptions {
  /** Recibe el porcentaje enviado (0 a 100) mientras el archivo viaja. */
  onProgress?: (percent: number) => void
  /** Al abortarlo se corta la conexión y el backend limpia el temporal. */
  signal?: AbortSignal
}

/**
 * POST /files?folderId=<id> con un multipart que lleva el campo "file".
 * El backend responde 202 cuando terminó de recibir el archivo y lo dejó
 * en cola; desde ahí hay que consultar el estado con getUploadStatus.
 */
export async function uploadFile(
  folderId: string,
  file: File,
  { onProgress, signal }: UploadFileOptions = {},
): Promise<UploadView> {
  const body = new FormData()
  body.append("file", file, file.name)

  const { data } = await api.post<UploadView>("/files", body, {
    params: { folderId },
    signal,
    onUploadProgress: (event) => {
      if (!onProgress) return
      // total puede faltar; en ese caso se usa el tamaño del archivo.
      const total = event.total ?? file.size
      if (!total) return
      onProgress(Math.min(100, Math.round((event.loaded / total) * 100)))
    },
  })
  return data
}

/** GET /files/{id}/status */
export async function getUploadStatus(id: string): Promise<UploadView> {
  const { data } = await api.get<UploadView>(`/files/${id}/status`)
  return data
}

/**
 * DELETE /files/{id}/upload. Sirve en queued, uploading y error.
 * Ojo: en queued y error el backend borra la fila, así que un
 * getUploadStatus posterior responde 404 FILE_NOT_FOUND.
 * Si la carga ya terminó responde 409 UPLOAD_ALREADY_FINISHED.
 */
export async function cancelUpload(id: string): Promise<CancelUploadResponse> {
  const { data } = await api.delete<CancelUploadResponse>(`/files/${id}/upload`)
  return data
}
