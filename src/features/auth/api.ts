import { api } from "@/lib/api"

/** Usuario con sesión (GET /auth/me y el "user" del login). */
export interface AuthUser {
  id: string
  username: string
  email: string
}

interface LoginResponse {
  accessToken: string
  tokenType: "Bearer"
  /** Segundos de validez del token. */
  expiresIn: number
  user: AuthUser
}

export interface RegisterInput {
  username: string
  email: string
  password: string
}

/** POST /auth/login. `username` también acepta el email. */
export async function loginRequest(
  username: string,
  password: string,
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", {
    username,
    password,
  })
  return data
}

/** POST /auth/register. No devuelve token: la página de login se encarga de iniciar sesión. */
export async function registerRequest(input: RegisterInput): Promise<void> {
  await api.post("/auth/register", input)
}

/** GET /auth/me: el usuario dueño del token guardado. */
export async function getMe(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>("/auth/me")
  return data
}
