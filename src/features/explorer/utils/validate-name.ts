import { extensionOf, mimeTypeFor } from "@/features/upload"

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

/**
 * Al renombrar un archivo no puede cambiar su tipo: el MIME de la nueva
 * extensión debe ser igual al tipo actual, que es el contentType o, si no
 * viene (null o ""), el de la extensión actual. La extensión se compara en
 * minúsculas: .JPG → .jpg y .jpg → .jpeg se aceptan; .jpg → .png, quitar la
 * extensión o usar una no permitida, no. Devuelve el mensaje o null.
 */
export function validateFileRename(
  currentName: string,
  currentType: string | null,
  newName: string,
): string | null {
  const name = newName.trim()
  const expected = currentType || mimeTypeFor(currentName)
  const next = mimeTypeFor(name)
  if (next !== null && next === expected) return null

  const currentExtension = extensionOf(currentName)
  const hint = currentExtension
    ? ` Usa una extensión del mismo tipo, como «.${currentExtension}».`
    : ""
  const newExtension = extensionOf(name)

  if (newExtension === null) {
    return `El nombre debe terminar con la extensión del archivo.${hint}`
  }
  if (next === null) {
    return `La extensión «.${newExtension}» no está permitida.${hint}`
  }
  return `No se puede cambiar el tipo del archivo.${hint}`
}
