import { describe, expect, it } from "vite-plus/test"

import { formatSize } from "./format-size"

describe("formatSize", () => {
  it("muestra bytes, KB y MB con coma decimal", () => {
    expect(formatSize(512)).toBe("512 B")
    expect(formatSize(200 * 1024)).toBe("200 KB")
    expect(formatSize(30 * 1024 * 1024)).toBe("30,0 MB")
    expect(formatSize(1.5 * 1024 * 1024)).toBe("1,5 MB")
  })

  it("devuelve un guion si el valor no es válido", () => {
    expect(formatSize(-1)).toBe("—")
    expect(formatSize(Number.NaN)).toBe("—")
  })
})
