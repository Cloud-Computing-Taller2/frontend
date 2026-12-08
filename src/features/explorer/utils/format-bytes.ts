const UNITS = ["B", "KB", "MB", "GB", "TB"] as const
const STEP = 1024

const numberFormat = new Intl.NumberFormat("es-CL", {
  maximumFractionDigits: 1,
})

/**
 * Convierte bytes a un tamaño legible en español (coma decimal, base 1024).
 * Ejemplos: 512 → "512 B", 204800 → "200 KB", 1572864 → "1,5 MB".
 * Devuelve "—" si el valor no es un número válido.
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—"

  let value = bytes
  let unitIndex = 0

  while (unitIndex < UNITS.length - 1) {
    // Se compara con el valor ya redondeado para evitar "1024 KB".
    const rounded = Math.round(value * 10) / 10
    if (rounded < STEP) break
    value /= STEP
    unitIndex++
  }

  const shown = unitIndex === 0 ? Math.round(value) : value
  return `${numberFormat.format(shown)} ${UNITS[unitIndex]}`
}
