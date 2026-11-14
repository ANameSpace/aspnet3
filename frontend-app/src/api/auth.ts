import { request } from './http'
import { clearSession, setSession } from './session'
import type { AuthResponse, LoginRequest, RegisterRequest } from './types'

const base = '/api/auth'

/**
 * Вход. При успехе токен и пользователь сохраняются в localStorage.
 * Ошибки: 401 — неверный логин/пароль, 403 — учётка отключена,
 * 429 — превышен лимит попыток (см. Retry-After в ApiError.problem).
 */
export async function login(payload: LoginRequest): Promise<AuthResponse> {
  const auth = await request<AuthResponse>(`${base}/login`, {
    method: 'POST',
    body: payload,
  })
  setSession(auth)
  return auth
}

/** Регистрация (роль User) с автоматическим входом. */
export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  const auth = await request<AuthResponse>(`${base}/register`, {
    method: 'POST',
    body: payload,
  })
  setSession(auth)
  return auth
}

/** Локальный выход: удаляет токен из localStorage. */
export function logout(): void {
  clearSession()
}
