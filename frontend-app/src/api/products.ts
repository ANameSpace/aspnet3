import { request, requestPaged } from './http'
import type {
  CreateProductRequest,
  PagedResponse,
  PatchProductRequest,
  Product,
  UpdateProductRequest,
} from './types'

const base = '/api/products'

/** GET /api/products?page&pageSize — публичный список. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Product>> {
  return requestPaged<Product>(base, { page, pageSize }, signal)
}

/** GET /api/products/{id} — публично. */
export function get(id: number, signal?: AbortSignal): Promise<Product> {
  return request<Product>(`${base}/${id}`, { signal })
}

/** POST /api/products — только Admin. */
export function create(payload: CreateProductRequest): Promise<Product> {
  return request<Product>(base, { method: 'POST', body: payload })
}

/** PUT /api/products/{id} — только Admin. */
export function update(id: number, payload: UpdateProductRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PUT', body: payload })
}

/** PATCH /api/products/{id} — только Admin. */
export function patch(id: number, payload: PatchProductRequest): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'PATCH', body: payload })
}

/** DELETE /api/products/{id} — только Admin. */
export function remove(id: number): Promise<void> {
  return request<void>(`${base}/${id}`, { method: 'DELETE' })
}
