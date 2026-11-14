import { request, requestPaged } from './http'
import type {
  Cart,
  CreateCartRequest,
  PagedResponse,
  PatchCartRequest,
  UpdateCartRequest,
} from './types'

const base = '/api/carts'

/** GET /api/carts?page&pageSize — требуется авторизация. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Cart>> {
  return requestPaged<Cart>(base, { page, pageSize }, signal)
}

/** GET /api/carts/{id} — требуется авторизация. */
export function get(id: number, signal?: AbortSignal): Promise<Cart> {
  return request<Cart>(`${base}/${id}`, { signal })
}

/** POST /api/carts — требуется авторизация. */
export function create(payload: CreateCartRequest): Promise<Cart> {
  return request<Cart>(base, { method: 'POST', body: payload })
}

/** PUT /api/carts/{id} — требуется авторизация. */
export function update(id: number, payload: UpdateCartRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/carts/{id} — требуется авторизация. */
export function patch(id: number, payload: PatchCartRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/carts/{id} — требуется авторизация. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
