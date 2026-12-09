import { zodResolver } from "@hookform/resolvers/zod"
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { registerRequest, useAuth } from "@/features/auth"
import { ApiRequestError, tokenStorage } from "@/lib/api"

// Mismas reglas que el backend (POST /auth/register).
const registerSchema = z.object({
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

type RegisterValues = z.infer<typeof registerSchema>

export const Route = createFileRoute("/register")({
  // Si ya hay sesión, no tiene sentido registrarse
  beforeLoad: () => {
    if (tokenStorage.get()) throw redirect({ to: "/drive" })
  },
  component: RegisterPage,
})

function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  })

  const onSubmit = handleSubmit(async (values) => {
    const input = { ...values, username: values.username.toLowerCase() }
    try {
      await registerRequest(input)
      // Loguea automáticamente al usuario después de registrarse
      await login(input.username, input.password)
      await navigate({ to: "/drive" })
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.code === "USERNAME_TAKEN") {
          setError("username", { message: "Ese usuario ya está en uso" })
          return
        }
        if (error.code === "EMAIL_TAKEN") {
          setError("email", { message: "Ese correo ya está registrado" })
          return
        }
        setError("root", { message: error.message })
        return
      }
      setError("root", { message: "No se pudo crear la cuenta" })
    }
  })

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>Regístrate para usar tu Drive.</CardDescription>
        </CardHeader>
        <form onSubmit={onSubmit} noValidate>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                autoComplete="username"
                {...register("username")}
              />
              {errors.username && (
                <p className="text-sm text-destructive">
                  {errors.username.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
            </Button>
            <p className="text-sm text-muted-foreground">
              ¿Ya tienes cuenta?{" "}
              <Link to="/login" className="underline">
                Inicia sesión
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
