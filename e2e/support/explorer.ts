/**
 * Selectores del explorador por rol y nombre accesible. Viven aquí para
 * que, si cambia un texto de la interfaz, se ajuste en un solo lugar.
 */
import type { Locator, Page } from "@playwright/test"

/** Nombre único por prueba, legible en la interfaz y en los reportes. */
export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

/** Botón con el nombre del elemento en la lista (abre la carpeta o el archivo). */
export function itemButton(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true })
}

/** Fila de la lista que contiene el elemento. */
export function itemRow(page: Page, name: string): Locator {
  return page.getByRole("row").filter({ has: itemButton(page, name) })
}

/** Abre el menú "⋮" del elemento y devuelve el menú. */
export async function openItemMenu(page: Page, name: string): Promise<Locator> {
  await page.getByRole("button", { name: `Acciones para ${name}` }).click()
  const menu = page.getByRole("menu")
  await menu.waitFor()
  return menu
}

/**
 * Aviso (toast) con ese título. Se busca dentro de la región de
 * notificaciones: Radix repite cada aviso en un anunciador oculto para
 * lectores de pantalla, que también tiene rol "status".
 */
export function toast(page: Page, title: string): Locator {
  return page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("status")
    .filter({ hasText: title })
}
