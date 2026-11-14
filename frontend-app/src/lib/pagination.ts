import type { PagedResponse } from '../api'

/**
 * Загружает все страницы коллекции.
 *
 * Backend не поддерживает фильтры в списках, поэтому для поиска и фильтрации
 * на клиенте удобнее один раз получить полный набор. Ограничение на число
 * страниц защищает от бесконечного цикла при некорректном X-Total-Count.
 */
export async function loadAllPages<T>(
  fetcher: (page: number, pageSize: number) => Promise<PagedResponse<T>>,
  pageSize = 100,
): Promise<T[]> {
  const first = await fetcher(1, pageSize)
  const items = [...first.items]
  const total = first.totalCount

  if (total === null || items.length >= total) {
    return items
  }

  let page = 2
  while (items.length < total && page <= 100) {
    const next = await fetcher(page, pageSize)
    if (next.items.length === 0) {
      break
    }

    items.push(...next.items)
    page += 1
  }

  return items
}
