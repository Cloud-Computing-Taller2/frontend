/**
 * Extensiones permitidas y su tipo MIME. Copia de MIME_BY_EXTENSION de
 * backend/src/uploads/upload-policy.ts, en el mismo orden: si el backend la
 * cambia, hay que copiarla de nuevo aquí.
 *
 * Es la única copia en el frontend: el explorador la importa desde
 * "@/features/upload".
 */
export const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  // Imágenes
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  raw: "image/x-raw",
  // Audio
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  flac: "audio/flac",
  aac: "audio/aac",
  // Video
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  // Documentos
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  odt: "application/vnd.oasis.opendocument.text",
  txt: "text/plain",
  csv: "text/csv",
  md: "text/markdown",
}

/** Extensiones permitidas, en el orden de la tabla. */
export const ALLOWED_EXTENSIONS: readonly string[] =
  Object.keys(MIME_BY_EXTENSION)

/**
 * Lo que va después del último punto, en minúsculas. null si no hay punto
 * o si el punto es el primer o el último carácter (".env", "nombre.").
 */
export function extensionOf(name: string): string | null {
  const dot = name.lastIndexOf(".")
  if (dot <= 0 || dot === name.length - 1) return null
  return name.slice(dot + 1).toLowerCase()
}

/**
 * Igual que mimeTypeFor del backend: el MIME según la extensión, o null si
 * no tiene extensión o no está permitida.
 */
export function mimeTypeFor(name: string): string | null {
  const extension = extensionOf(name)
  if (extension === null || !Object.hasOwn(MIME_BY_EXTENSION, extension)) {
    return null
  }
  return MIME_BY_EXTENSION[extension] ?? null
}
