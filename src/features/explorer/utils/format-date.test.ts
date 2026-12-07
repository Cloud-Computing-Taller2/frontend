import { describe, expect, it } from "vite-plus/test"

import { formatDate, formatFullDate } from "./format-date"

// Las fechas se construyen en hora local para que las pruebas no dependan
// de la zona horaria de quien las corre.
function local(year: number, month: number, day: number, hour = 12, min = 0) {
  return new Date(year, month, day, hour, min).toISOString()
}

const NOW = new Date(2026, 11, 7, 18, 0)

describe("formatDate", () => {
  it("muestra solo la hora si es hoy", () => {
    expect(formatDate(local(2026, 11, 7, 14, 5), NOW)).toBe("14:05")
    expect(formatDate(local(2026, 11, 7, 0, 0), NOW)).toBe("00:00")
  })

  it("muestra día y mes si es de este año", () => {
    expect(formatDate(local(2026, 11, 6), NOW)).toBe("6 dic")
    expect(formatDate(local(2026, 0, 15), NOW)).toBe("15 ene")
  })

  it("agrega el año si es de otro año", () => {
    expect(formatDate(local(2025, 11, 7), NOW)).toBe("7 dic 2025")
  })

  it('devuelve "—" si la fecha no es válida', () => {
    expect(formatDate("no-es-fecha", NOW)).toBe("—")
    expect(formatDate("", NOW)).toBe("—")
  })
})

describe("formatFullDate", () => {
  it("muestra la fecha completa en español", () => {
    expect(formatFullDate(local(2026, 11, 7, 14, 5))).toBe(
      "7 de diciembre de 2026, 14:05",
    )
  })

  it('devuelve "—" si la fecha no es válida', () => {
    expect(formatFullDate("no-es-fecha")).toBe("—")
  })
})
