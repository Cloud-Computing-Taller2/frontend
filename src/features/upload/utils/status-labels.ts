import type { UploadStatus } from "../types"

/** Texto de cada estado en el panel de cargas. */
export const STATUS_LABELS: Record<UploadStatus, string> = {
  pending: "En espera",
  sending: "Enviando",
  queued: "En cola",
  uploading: "Subiendo",
  ready: "Listo",
  cancelled: "Cancelado",
  error: "Error",
}

/** Título del panel: cuántas cargas siguen activas o un resumen si no hay. */
export function panelTitle(active: number, total: number): string {
  if (active === 1) return "Subiendo 1 archivo"
  if (active > 1) return `Subiendo ${active} archivos`
  return total === 1 ? "1 carga terminada" : `${total} cargas terminadas`
}
