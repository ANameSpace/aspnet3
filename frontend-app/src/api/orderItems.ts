import { request, requestPaged } from './http'
import type {
  CreateOrderItemRequest,
  OrderItem,
  PagedResponse,
  PatchOrderItemRequest,
  UpdateOrderItemRequest,
} from './types'

const base = '/api/orderitems'

/** GET /api/orderitems?page&pageSize — требуется авторизация. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<OrderItem>> {
  return requestPaged<OrderItem>(base, { page, pageSize }, signal)
}

/** GET /api/orderitems/{id} — требуется авторизация. */
export function get(id: number, signal?: AbortSignal): Promise<OrderItem> {
  return request<OrderItem>(`${base}/${id}`, { signal })
}

/** POST /api/orderitems — требуется авторизация. */
export function create(payload: CreateOrderItemRequest): Promise<OrderItem> {
  return request<OrderItem>(base, { method: 'POST', body: payload })
}

/** PUT /api/orderitems/{id} — требуется авторизация. */
export function update(
  id: number,
  payload: UpdateOrderItemRequest,
): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/orderitems/{id} — требуется авторизация. */
export function patch(
  id: number,
  payload: PatchOrderItemRequest,
): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/orderitems/{id} — требуется авторизация. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
