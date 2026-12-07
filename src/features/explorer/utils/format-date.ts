import { format, isSameDay, isSameYear, isValid, parseISO } from "date-fns"
import { es } from "date-fns/locale"

function parse(iso: string): Date | null {
  const date = parseISO(iso)
  return isValid(date) ? date : null
}

/**
 * Fecha corta para listas y tarjetas, en hora local:
 * - hoy → "14:05"
 * - este año → "7 dic"
 * - otro año → "7 dic 2025"
 * Devuelve "—" si la fecha no es válida.
 */
export function formatDate(iso: string, now: Date = new Date()): string {
  const date = parse(iso)
  if (!date) return "—"

  if (isSameDay(date, now)) return format(date, "HH:mm", { locale: es })
  if (isSameYear(date, now)) return format(date, "d MMM", { locale: es })
  return format(date, "d MMM yyyy", { locale: es })
}

/**
 * Fecha completa para tooltips o atributos title:
 * "7 de diciembre de 2026, 14:05".
 */
export function formatFullDate(iso: string): string {
  const date = parse(iso)
  if (!date) return "—"

  return format(date, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })
}
