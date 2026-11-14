/**
 * Базовый адрес API. По умолчанию — локальный профиль http бэкенда.
 * Переопределяется через VITE_API_BASE_URL (см. .env.example).
 */
const DEFAULT_API_BASE_URL = 'http://localhost:5164'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
).replace(/\/+$/, '')
