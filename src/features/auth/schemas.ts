import { z } from "zod"

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Ingresa tu usuario o correo"),
  password: z.string().min(1, "Ingresa tu contraseña"),
})

export type LoginValues = z.infer<typeof loginSchema>

// Mismas reglas que el backend (POST /auth/register).
export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._-]{3,30}$/,
      "Entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo",
    ),
  email: z
    .string()
    .trim()
    .max(254, "El correo es demasiado largo")
    .email("Correo no válido"),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Máximo 72 caracteres",
    )
    .refine(
      (value) => /\p{L}/u.test(value) && /\d/.test(value),
      "Debe tener al menos una letra y un número",
    ),
})

export type RegisterValues = z.infer<typeof registerSchema>
