/**
 * Tamaño legible para el panel (base 1024, coma decimal).
 * Nota: el explorador tiene su propio formatBytes en
 * features/explorer/utils. Si el equipo lo mueve a src/lib, este archivo
 * se reemplaza por ese; por ahora no se toca el módulo de F.
 */
export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—"
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  return `${(kb / 1024).toFixed(1).replace(".", ",")} MB`
}
