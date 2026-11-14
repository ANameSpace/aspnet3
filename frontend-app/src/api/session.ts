import type { AuthResponse, AuthUser } from './types'

const TOKEN_KEY = 'psite3.accessToken'
const USER_KEY = 'psite3.authUser'
const EXPIRES_KEY = 'psite3.expiresAtUtc'

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Хранилище может быть недоступно (приватный режим, запрет cookies) —
    // в этом случае сессия живёт только до перезагрузки страницы.
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

/** Сохраняет токен и данные пользователя после входа/регистрации. */
export function setSession(auth: AuthResponse): void {
  write(TOKEN_KEY, auth.accessToken)
  write(USER_KEY, JSON.stringify(auth.user))
  write(EXPIRES_KEY, auth.expiresAtUtc)
}

/** Удаляет сохранённую сессию (выход из системы). */
export function clearSession(): void {
  remove(TOKEN_KEY)
  remove(USER_KEY)
  remove(EXPIRES_KEY)
}

export function getAccessToken(): string | null {
  return read(TOKEN_KEY)
}

/** Обновляет сохранённого пользователя (например, после редактирования профиля). */
export function setStoredUser(user: AuthUser): void {
  write(USER_KEY, JSON.stringify(user))
}

export function getStoredUser(): AuthUser | null {
  const raw = read(USER_KEY)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

/** Проверяет, что токен есть и срок его действия ещё не истёк. */
export function isAuthenticated(): boolean {
  return getAccessToken() !== null && !isSessionExpired()
}

export function isSessionExpired(): boolean {
  const raw = read(EXPIRES_KEY)
  if (!raw) {
    return true
  }

  const expiresAt = Date.parse(raw)
  return Number.isNaN(expiresAt) ? true : expiresAt <= Date.now()
}
