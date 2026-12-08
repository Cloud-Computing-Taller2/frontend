/** Largo máximo de un nombre, igual que en el backend. */
export const MAX_NAME_LENGTH = 255

/** Caracteres de control (C0 y DEL), que el backend rechaza. */
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/

/**
 * Forma en que el backend compara nombres: sin espacios en los extremos y
 * en Unicode NFC (así "é" escrita de dos formas cuenta como la misma).
 */
export function normalizeName(name: string): string {
  return name.trim().normalize("NFC")
}

/**
 * Valida un nombre de carpeta o archivo con las mismas reglas que el
 * backend. Devuelve el mensaje de error, o null si es válido. Se valida el
 * nombre sin espacios en los extremos, que es el que se envía.
 */
export function validateName(name: string): string | null {
  const trimmed = name.trim()

  if (trimmed === "") return "Escribe un nombre."
  if (trimmed === "." || trimmed === "..") {
    return "El nombre no puede ser «.» ni «..»."
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return `El nombre no puede tener más de ${MAX_NAME_LENGTH} caracteres.`
  }
  if (/[/\\]/.test(trimmed)) return "El nombre no puede contener «/» ni «\\»."
  if (CONTROL_CHARS.test(trimmed)) {
    return "El nombre contiene caracteres no permitidos."
  }
  return null
}
