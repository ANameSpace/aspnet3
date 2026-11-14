import { request, requestPaged } from './http'
import type {
  CreateOrderRequest,
  Order,
  PagedResponse,
  PatchOrderRequest,
  UpdateOrderRequest,
} from './types'

const base = '/api/orders'

/** GET /api/orders?page&pageSize — требуется авторизация. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Order>> {
  return requestPaged<Order>(base, { page, pageSize }, signal)
}

/** GET /api/orders/{id} — требуется авторизация. */
export function get(id: number, signal?: AbortSignal): Promise<Order> {
  return request<Order>(`${base}/${id}`, { signal })
}

/** POST /api/orders — требуется авторизация. */
export function create(payload: CreateOrderRequest): Promise<Order> {
  return request<Order>(base, { method: 'POST', body: payload })
}

/** PUT /api/orders/{id} — требуется авторизация. */
export function update(id: number, payload: UpdateOrderRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/orders/{id} — требуется авторизация. */
export function patch(id: number, payload: PatchOrderRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/orders/{id} — требуется авторизация. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
