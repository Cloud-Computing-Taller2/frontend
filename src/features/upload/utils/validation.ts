/**
 * Validación en el cliente antes de enviar. El backend vuelve a validar;
 * esto solo evita esperar a que un archivo inválido termine de subir.
 * Debe calzar con backend/src/uploads/upload-policy.ts, MAX_UPLOAD_BYTES
 * y client_max_body_size de NGINX.
 */

/** 50 MB, igual que MAX_UPLOAD_BYTES y client_max_body_size 50m. */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

const MAX_NAME_LENGTH = 255

/** Extensiones que acepta el backend. */
export const ALLOWED_EXTENSIONS: readonly string[] = [
  // Imágenes
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "raw",
  // Audio
  "mp3",
  "wav",
  "ogg",
  "m4a",
  "flac",
  "aac",
  // Video
  "mp4",
  "webm",
  "mov",
  "mkv",
  "avi",
  // Documentos
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "odt",
  "txt",
  "csv",
  "md",
]

/** Valor para el atributo accept del <input type="file">. */
export const ACCEPT_ATTRIBUTE = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(
  ",",
)

export type UploadValidationError =
  | "FILE_TOO_LARGE"
  | "EXTENSION_NOT_ALLOWED"
  | "INVALID_NAME"

export type UploadValidation =
  | { ok: true }
  | { ok: false; code: UploadValidationError; message: string }

/** Extensión en minúsculas, o null si el nombre no tiene una. */
export function extensionOf(name: string): string | null {
  const dot = name.lastIndexOf(".")
  if (dot <= 0 || dot === name.length - 1) return null
  return name.slice(dot + 1).toLowerCase()
}

/** Revisa nombre, extensión y tamaño, en ese orden. */
export function validateFile(
  file: Pick<File, "name" | "size">,
  maxBytes: number = MAX_UPLOAD_BYTES,
): UploadValidation {
  const name = file.name.trim()
  if (!name || name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      code: "INVALID_NAME",
      message: "El nombre del archivo no es válido",
    }
  }

  const ext = extensionOf(name)
  if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      ok: false,
      code: "EXTENSION_NOT_ALLOWED",
      message: ext
        ? `No se permiten archivos .${ext}`
        : "El archivo no tiene una extensión permitida",
    }
  }

  if (file.size > maxBytes) {
    const mb = Math.floor(maxBytes / (1024 * 1024))
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `El archivo supera el máximo de ${mb} MB`,
    }
  }

  return { ok: true }
}
