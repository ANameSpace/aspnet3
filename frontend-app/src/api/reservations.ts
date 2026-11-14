import { request, requestPaged } from './http'
import type {
  CreateReservationRequest,
  PagedResponse,
  Reservation,
} from './types'

const base = '/api/reservations'

/** GET /api/reservations?page&pageSize — требуется авторизация. */
export function list(
  page = 1,
  pageSize = 10,
  signal?: AbortSignal,
): Promise<PagedResponse<Reservation>> {
  return requestPaged<Reservation>(base, { page, pageSize }, signal)
}

/** GET /api/reservations/{id} — требуется авторизация. */
export function get(id: number, signal?: AbortSignal): Promise<Reservation> {
  return request<Reservation>(`${base}/${id}`, { signal })
}

/** POST /api/reservations — создаёт активное резервирование. */
export function create(
  payload: CreateReservationRequest,
): Promise<Reservation> {
  return request<Reservation>(base, { method: 'POST', body: payload })
}

/** POST /api/reservations/{id}/cancel — отменяет резервирование. */
export function cancel(id: number): Promise<Reservation> {
  return request<Reservation>(`${base}/${id}/cancel`, { method: 'POST' })
}
