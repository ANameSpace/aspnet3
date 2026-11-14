import { request, requestPaged } from './http'
import type {
  Category,
  CreateCategoryRequest,
  PagedResponse,
  PatchCategoryRequest,
  UpdateCategoryRequest,
} from './types'

const base = '/api/categories'

/** GET /api/categories?page&pageSize — публично. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Category>> {
  return requestPaged<Category>(base, { page, pageSize }, signal)
}

/** GET /api/categories/{id} — публично. */
export function get(id: number, signal?: AbortSignal): Promise<Category> {
  return request<Category>(`${base}/${id}`, { signal })
}

/** POST /api/categories — только Admin. */
export function create(payload: CreateCategoryRequest): Promise<Category> {
  return request<Category>(base, { method: 'POST', body: payload })
}

/** PUT /api/categories/{id} — только Admin. */
export function update(id: number, payload: UpdateCategoryRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/categories/{id} — только Admin. */
export function patch(id: number, payload: PatchCategoryRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/categories/{id} — только Admin. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
