import { mimeTypeFor } from "@/features/upload"

import type { ExplorerItem } from "../types"

export type FileKind =
  | "folder"
  | "image"
  | "audio"
  | "video"
  | "pdf"
  | "document"
  | "spreadsheet"
  | "other"

/** Nombre legible de cada tipo, para aria-label y textos de la interfaz. */
export const FILE_KIND_LABELS: Record<FileKind, string> = {
  folder: "Carpeta",
  image: "Imagen",
  audio: "Audio",
  video: "Video",
  pdf: "PDF",
  document: "Documento",
  spreadsheet: "Planilla",
  other: "Archivo",
}

// Clasificación de los MIME de MIME_BY_EXTENSION (de "@/features/upload") que
// no se reconocen por su prefijo (image/*, audio/*, video/*).
const DOCUMENT_TYPES = new Set([
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "text/plain",
  "text/markdown",
  // Presentaciones: no tienen tipo propio en la interfaz.
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
])

const SPREADSHEET_TYPES = new Set([
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
])

export function kindFromContentType(contentType: string): FileKind | null {
  // Quita parámetros como "; charset=utf-8".
  const type = contentType.split(";")[0]?.trim().toLowerCase() ?? ""

  if (type.startsWith("image/")) return "image"
  if (type.startsWith("audio/")) return "audio"
  if (type.startsWith("video/")) return "video"
  if (type === "application/pdf") return "pdf"
  if (DOCUMENT_TYPES.has(type)) return "document"
  if (SPREADSHEET_TYPES.has(type)) return "spreadsheet"
  return null
}

/** Tipo según la extensión, pasando por la tabla MIME del backend. */
function kindFromName(name: string): FileKind | null {
  const type = mimeTypeFor(name)
  return type === null ? null : kindFromContentType(type)
}

/**
 * Tipo de un archivo según su contentType. Si falta o es genérico (por
 * ejemplo application/octet-stream), se usa el MIME de la extensión según
 * la tabla del backend; una extensión fuera de la tabla da "other".
 */
export function getFileKindFromFile(
  contentType: string,
  name: string,
): FileKind {
  return kindFromContentType(contentType) ?? kindFromName(name) ?? "other"
}

export function getFileKind(item: ExplorerItem): FileKind {
  if (item.type === "folder") return "folder"
  return getFileKindFromFile(item.contentType, item.name)
}
