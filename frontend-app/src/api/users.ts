import { request, requestPaged } from './http'
import type {
  CreateUserRequest,
  PagedResponse,
  PatchUserRequest,
  UpdateUserRequest,
  User,
} from './types'

const base = '/api/users'

/**
 * GET /api/users?page&pageSize — только Admin.
 * Обычный пользователь получает 403.
 */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<User>> {
  return requestPaged<User>(base, { page, pageSize }, signal)
}

/**
 * GET /api/users/{id} — владелец или Admin.
 * Чужой профиль для обычного пользователя — 403.
 */
export function get(id: number, signal?: AbortSignal): Promise<User> {
  return request<User>(`${base}/${id}`, { signal })
}

/** POST /api/users — только Admin. */
export function create(payload: CreateUserRequest): Promise<User> {
  return request<User>(base, { method: 'POST', body: payload })
}

/**
 * PUT /api/users/{id} — владелец или Admin.
 * Обычный пользователь не может менять roleId/isActive (403).
 */
export function update(id: number, payload: UpdateUserRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/**
 * PATCH /api/users/{id} — владелец или Admin.
 * Обычному пользователю запрещены поля roleId/isActive (403).
 */
export function patch(id: number, payload: PatchUserRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/users/{id} — владелец или Admin. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
