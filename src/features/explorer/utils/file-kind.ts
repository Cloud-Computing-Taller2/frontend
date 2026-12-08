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

const DOCUMENT_TYPES = new Set([
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "application/rtf",
  "text/plain",
  "text/markdown",
  // Presentaciones: no tienen tipo propio en la interfaz.
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.presentation",
])

const SPREADSHEET_TYPES = new Set([
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.oasis.opendocument.spreadsheet",
  "text/csv",
  "text/tab-separated-values",
])

const EXTENSION_KINDS: Record<string, FileKind> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  heic: "image",
  mp3: "audio",
  wav: "audio",
  ogg: "audio",
  m4a: "audio",
  flac: "audio",
  mp4: "video",
  mov: "video",
  webm: "video",
  mkv: "video",
  avi: "video",
  pdf: "pdf",
  doc: "document",
  docx: "document",
  odt: "document",
  rtf: "document",
  txt: "document",
  md: "document",
  ppt: "document",
  pptx: "document",
  odp: "document",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  ods: "spreadsheet",
  csv: "spreadsheet",
  tsv: "spreadsheet",
}

function kindFromContentType(contentType: string): FileKind | null {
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

function kindFromName(name: string): FileKind | null {
  const dot = name.lastIndexOf(".")
  if (dot <= 0) return null
  return EXTENSION_KINDS[name.slice(dot + 1).toLowerCase()] ?? null
}

/**
 * Tipo de un archivo según su contentType. Si el contentType es genérico
 * (por ejemplo application/octet-stream) se usa la extensión del nombre.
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
