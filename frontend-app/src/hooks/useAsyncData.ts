import { useCallback, useEffect, useState } from 'react'
import type { DependencyList } from 'react'

export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: unknown
  reload: () => void
}

/**
 * Загружает данные при монтировании и при изменении deps.
 * deps должны включать всё, от чего зависит loader (страница, id и т. п.).
 */
export function useAsyncData<T>(
  loader: () => Promise<T>,
  deps: DependencyList,
): AsyncState<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false

    setLoading(true)
    setError(null)

    loader()
      .then((result) => {
        if (!cancelled) {
          setData(result)
          setLoading(false)
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason)
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
    // loader намеренно не в deps: вызывающая сторона перечисляет свои зависимости.
  }, [...deps, version])

  const reload = useCallback(() => {
    setVersion((current) => current + 1)
  }, [])

  return { data, loading, error, reload }
}
