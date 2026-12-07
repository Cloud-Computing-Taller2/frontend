import { describe, expect, it } from "vite-plus/test"

import { formatBytes } from "./format-bytes"

describe("formatBytes", () => {
  it("muestra bytes sin decimales", () => {
    expect(formatBytes(0)).toBe("0 B")
    expect(formatBytes(512)).toBe("512 B")
  })

  it("convierte a KB, MB, GB y TB en base 1024", () => {
    expect(formatBytes(1024)).toBe("1 KB")
    expect(formatBytes(204800)).toBe("200 KB")
    expect(formatBytes(1024 ** 2)).toBe("1 MB")
    expect(formatBytes(1024 ** 3)).toBe("1 GB")
    expect(formatBytes(1024 ** 4)).toBe("1 TB")
  })

  it("usa coma decimal y como máximo un decimal", () => {
    expect(formatBytes(1536)).toBe("1,5 KB")
    expect(formatBytes(1.5 * 1024 ** 2)).toBe("1,5 MB")
    expect(formatBytes(Math.round(3.47 * 1024 ** 2))).toBe("3,5 MB")
  })

  it("sube de unidad cuando el redondeo llegaría a 1024", () => {
    expect(formatBytes(1024 ** 2 - 1)).toBe("1 MB")
  })

  it("no pasa de TB", () => {
    // es-CL agrupa miles con punto.
    expect(formatBytes(2048 * 1024 ** 4)).toBe("2.048 TB")
  })

  it('devuelve "—" para valores inválidos', () => {
    expect(formatBytes(-1)).toBe("—")
    expect(formatBytes(Number.NaN)).toBe("—")
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("—")
  })
})
