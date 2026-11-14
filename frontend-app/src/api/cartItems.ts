import { request, requestPaged } from './http'
import type {
  CartItem,
  CreateCartItemRequest,
  PagedResponse,
  PatchCartItemRequest,
  UpdateCartItemRequest,
} from './types'

const base = '/api/cartitems'

/** GET /api/cartitems?page&pageSize — требуется авторизация. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<CartItem>> {
  return requestPaged<CartItem>(base, { page, pageSize }, signal)
}

/** GET /api/cartitems/{id} — требуется авторизация. */
export function get(id: number, signal?: AbortSignal): Promise<CartItem> {
  return request<CartItem>(`${base}/${id}`, { signal })
}

/** POST /api/cartitems — требуется авторизация. */
export function create(payload: CreateCartItemRequest): Promise<CartItem> {
  return request<CartItem>(base, { method: 'POST', body: payload })
}

/** PUT /api/cartitems/{id} — требуется авторизация. */
export function update(
  id: number,
  payload: UpdateCartItemRequest,
): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/cartitems/{id} — требуется авторизация. */
export function patch(
  id: number,
  payload: PatchCartItemRequest,
): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/cartitems/{id} — требуется авторизация. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
