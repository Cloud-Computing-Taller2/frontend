import { getDownloadUrl } from "./api"

/**
 * Abre la URL firmada con un <a> en la misma pestaña. No se usa una
 * pestaña nueva: después de un await el navegador puede bloquearla como
 * ventana emergente. Como la URL viene con Content-Disposition
 * "attachment" (backend/src/files/file-storage.ts), el navegador descarga
 * el archivo y la app no se va de la página.
 *
 * El <a> se agrega al body antes del click porque algunas versiones de
 * Firefox ignoran el click en un enlace que no está en el documento, y
 * se quita enseguida, aunque el click falle. `doc` se puede reemplazar
 * en las pruebas.
 */
export function startDownload(url: string, doc: Document = document): void {
  const link = doc.createElement("a")
  link.href = url
  doc.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
  }
}

/** Pide la URL de descarga del archivo y la abre. */
export async function downloadFile(
  fileId: string,
  doc: Document = document,
): Promise<void> {
  const { url } = await getDownloadUrl(fileId)
  startDownload(url, doc)
}
