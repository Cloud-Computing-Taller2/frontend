// API pública del módulo de carga de archivos (G).
// Los demás módulos importan solo desde aquí.

// Para montar en el layout (E) y en la carpeta abierta del explorador (F).
export { UploadsProvider } from "./uploads-provider"
export { UploadPanel } from "./components/upload-panel"
export { UploadButton, UploadDropzone } from "./components/upload-dropzone"
export { useUploads } from "./uploads-context"
export type { UploadsContextValue } from "./uploads-context"

// Tipos y utilidades que pueden servir a otros módulos.
export { isFinalStatus } from "./types"
export type { SettledStatus, UploadStatus, UploadView } from "./types"
export type { UploadItem } from "./uploads-reducer"
export {
  ACCEPT_ATTRIBUTE,
  MAX_UPLOAD_BYTES,
  validateFile,
} from "./utils/validation"
// Tabla única de extensiones y MIME del frontend (copia de la del backend).
export {
  ALLOWED_EXTENSIONS,
  extensionOf,
  MIME_BY_EXTENSION,
  mimeTypeFor,
} from "./utils/mime-types"
