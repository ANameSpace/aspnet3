import { API_BASE_URL } from './config'
import { getAccessToken } from './session'
import type { PagedResponse, ProblemDetails } from './types'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: HttpMethod
  body?: unknown
  query?: Record<string, QueryValue>
  signal?: AbortSignal
}

/**
 * Ошибка API. Для ответов ASP.NET Core содержит разобранный ProblemDetails,
 * поэтому UI может показать status (401/403/429/400) и detail/errors.
 */
export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails | null
  /** Значение заголовка Retry-After в секундах (для ответов 429). */
  readonly retryAfterSeconds: number | null

  constructor(
    status: number,
    problem: ProblemDetails | null,
    retryAfterSeconds: number | null = null,
  ) {
    super(problem?.detail ?? problem?.title ?? `Запрос завершился со статусом ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_BASE_URL}${path}`
  if (!query) {
    return url
  }

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) {
      params.set(key, String(value))
    }
  }

  const search = params.toString()
  return search ? `${url}?${search}` : url
}

async function readProblem(response: Response): Promise<ProblemDetails | null> {
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('json')) {
    return null
  }

  try {
    return (await response.json()) as ProblemDetails
  } catch {
    return null
  }
}

function readRetryAfter(response: Response): number | null {
  const header = response.headers.get('Retry-After')
  if (header === null) {
    return null
  }

  const seconds = Number(header)
  return Number.isFinite(seconds) ? seconds : null
}

async function send(path: string, options: RequestOptions = {}): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' })

  const token = getAccessToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let body: BodyInit | undefined
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
  })

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      // Сессия истекла или токен отозван — провайдер авторизации сбросит состояние.
      window.dispatchEvent(new Event('psite3:unauthorized'))
    }

    throw new ApiError(
      response.status,
      await readProblem(response),
      readRetryAfter(response),
    )
  }

  return response
}

async function readBody<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}

/** Выполняет запрос и возвращает разобранное тело ответа. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options)
  return readBody<T>(response)
}

/** Выполняет запрос к списочному эндпоинту, учитывая заголовок X-Total-Count. */
export async function requestPaged<T>(
  path: string,
  query: Record<string, QueryValue>,
  signal?: AbortSignal,
): Promise<PagedResponse<T>> {
  const response = await send(path, { method: 'GET', query, signal })
  const items = await readBody<T[]>(response)
  const totalCount = response.headers.get('X-Total-Count')

  return {
    items: items ?? [],
    totalCount: totalCount === null ? null : Number(totalCount),
  }
}
