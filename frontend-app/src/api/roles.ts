import { request, requestPaged } from './http'
import type {
  CreateRoleRequest,
  PagedResponse,
  PatchRoleRequest,
  Role,
  UpdateRoleRequest,
} from './types'

const base = '/api/roles'

/** GET /api/roles?page&pageSize — только Admin. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Role>> {
  return requestPaged<Role>(base, { page, pageSize }, signal)
}

/** GET /api/roles/{id} — только Admin. */
export function get(id: number, signal?: AbortSignal): Promise<Role> {
  return request<Role>(`${base}/${id}`, { signal })
}

/** POST /api/roles — только Admin. */
export function create(payload: CreateRoleRequest): Promise<Role> {
  return request<Role>(base, { method: 'POST', body: payload })
}

/** PUT /api/roles/{id} — только Admin. */
export function update(id: number, payload: UpdateRoleRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/roles/{id} — только Admin. */
export function patch(id: number, payload: PatchRoleRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/roles/{id} — только Admin. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
