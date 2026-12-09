import { describe, expect, it } from "vite-plus/test"

import { loginSchema, registerSchema } from "./schemas"

const valid = {
  username: "nuevo.user",
  email: "nuevo@example.com",
  password: "clave1234",
}

/** Mensaje de error del campo, o undefined si el formulario es válido. */
function registerError(
  input: Partial<typeof valid>,
  field: keyof typeof valid,
) {
  const result = registerSchema.safeParse({ ...valid, ...input })
  if (result.success) return undefined
  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe("loginSchema", () => {
  it("acepta usuario y contraseña, y quita espacios al usuario", () => {
    const result = loginSchema.safeParse({
      username: "  alice ",
      password: "x",
    })
    expect(result.success).toBe(true)
    expect(result.data?.username).toBe("alice")
  })

  it("pide usuario y contraseña", () => {
    const result = loginSchema.safeParse({ username: "   ", password: "" })
    expect(result.success).toBe(false)
    const messages = result.error?.issues.map((issue) => issue.message)
    expect(messages).toContain("Ingresa tu usuario o correo")
    expect(messages).toContain("Ingresa tu contraseña")
  })
})

describe("registerSchema", () => {
  it("acepta datos válidos", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true)
  })

  it("quita espacios al usuario y al correo", () => {
    const result = registerSchema.safeParse({
      ...valid,
      username: " nuevo.user ",
      email: " nuevo@example.com ",
    })
    expect(result.data).toMatchObject({
      username: "nuevo.user",
      email: "nuevo@example.com",
    })
  })

  it.each(["ab", "a".repeat(31), "con espacio", "ñandu", "user@"])(
    "rechaza el usuario %j",
    (username) => {
      expect(registerError({ username }, "username")).toMatch(/Entre 3 y 30/)
    },
  )

  it.each(["abc", "a".repeat(30), "Mayus.OK", "a_b-c.1"])(
    "acepta el usuario %j",
    (username) => {
      expect(registerError({ username }, "username")).toBeUndefined()
    },
  )

  it("rechaza un correo inválido", () => {
    expect(registerError({ email: "sin-arroba" }, "email")).toBe(
      "Correo no válido",
    )
  })

  it("rechaza un correo de más de 254 caracteres", () => {
    const email = `${"a".repeat(250)}@example.com`
    expect(registerError({ email }, "email")).toBe(
      "El correo es demasiado largo",
    )
  })

  it("pide mínimo 8 caracteres de contraseña", () => {
    expect(registerError({ password: "corta1" }, "password")).toBe(
      "Mínimo 8 caracteres",
    )
  })

  it.each(["solotexto", "12345678"])(
    "pide letra y número en la contraseña %j",
    (password) => {
      expect(registerError({ password }, "password")).toBe(
        "Debe tener al menos una letra y un número",
      )
    },
  )

  it("acepta letras con tilde o ñ como letra", () => {
    expect(registerError({ password: "ñandú123" }, "password")).toBeUndefined()
  })

  it("acepta 72 bytes y rechaza 73", () => {
    const max = `1${"a".repeat(71)}`
    expect(registerError({ password: max }, "password")).toBeUndefined()
    expect(registerError({ password: `${max}a` }, "password")).toBe(
      "Máximo 72 caracteres",
    )
  })

  it("cuenta bytes, no letras: la ñ ocupa 2", () => {
    // 37 caracteres, pero 73 bytes.
    const password = `1${"ñ".repeat(36)}`
    expect(registerError({ password }, "password")).toBe("Máximo 72 caracteres")
  })
})
