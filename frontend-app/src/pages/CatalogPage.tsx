import { useMemo, useState } from 'react'
import { api } from '../api'
import type { Category, Product } from '../api'
import { EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { ProductCard } from '../components/ProductCard'
import { useAsyncData } from '../hooks/useAsyncData'
import { plural } from '../lib/format'
import { loadAllPages } from '../lib/pagination'

interface CatalogData {
  products: Product[]
  categories: Category[]
}

type SortMode = 'default' | 'price-asc' | 'price-desc' | 'name' | 'stock'

const sortOptions: Array<{ value: SortMode; label: string }> = [
  { value: 'default', label: 'По умолчанию' },
  { value: 'name', label: 'По названию' },
  { value: 'price-asc', label: 'Сначала дешевле' },
  { value: 'price-desc', label: 'Сначала дороже' },
  { value: 'stock', label: 'По наличию' },
]

export function CatalogPage() {
  const { data, loading, error, reload } = useAsyncData<CatalogData>(async () => {
    const [products, categories] = await Promise.all([
      loadAllPages<Product>((page, pageSize) =>
        api.products.list(page, pageSize),
      ),
      loadAllPages<Category>((page, pageSize) =>
        api.categories.list(page, pageSize),
      ),
    ])

    return { products, categories }
  }, [])

  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [sort, setSort] = useState<SortMode>('default')

  const categoryNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const category of data?.categories ?? []) {
      map.set(category.idCategory, category.name)
    }
    return map
  }, [data])

  const categoryCounts = useMemo(() => {
    const map = new Map<number, number>()
    for (const product of data?.products ?? []) {
      map.set(product.categoryId, (map.get(product.categoryId) ?? 0) + 1)
    }
    return map
  }, [data])

  const visibleProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    let result = data?.products ?? []

    if (categoryId !== null) {
      result = result.filter((product) => product.categoryId === categoryId)
    }

    if (normalized) {
      result = result.filter((product) => {
        const haystack = `${product.name} ${product.description ?? ''}`.toLowerCase()
        return haystack.includes(normalized)
      })
    }

    const sorted = [...result]
    switch (sort) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
        break
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price)
        break
      case 'stock':
        sorted.sort((a, b) => b.stockQuantity - a.stockQuantity)
        break
      default:
        break
    }

    return sorted
  }, [data, query, categoryId, sort])

  return (
    <div className="stack">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Каталог магазина</p>
          <h1>Техника и аксессуары PSite3</h1>
          <p className="muted hero-lead">
            Выберите товар, положите его в корзину или забронируйте на складе.
            Цены и остатки подтягиваются напрямую из ASP.NET Core API.
          </p>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{data?.products.length ?? 0}</strong>
            <span>{plural(data?.products.length ?? 0, 'товар', 'товара', 'товаров')}</span>
          </div>
          <div>
            <strong>{data?.categories.length ?? 0}</strong>
            <span>
              {plural(
                data?.categories.length ?? 0,
                'категория',
                'категории',
                'категорий',
              )}
            </span>
          </div>
        </div>
      </section>

      {error != null && <ErrorBanner error={error} onRetry={reload} />}

      <section className="catalog-toolbar" aria-label="Фильтры каталога">
        <label className="field search-field">
          <span className="field-label">Поиск по названию и описанию</span>
          <input
            className="input"
            type="search"
            placeholder="Например, ноутбук"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Сортировка</span>
          <select
            className="input"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="chip-row" role="group" aria-label="Категории">
        <button
          type="button"
          className={categoryId === null ? 'chip active' : 'chip'}
          onClick={() => setCategoryId(null)}
        >
          Все товары
          <span className="chip-count">{data?.products.length ?? 0}</span>
        </button>
        {(data?.categories ?? []).map((category) => (
          <button
            key={category.idCategory}
            type="button"
            className={categoryId === category.idCategory ? 'chip active' : 'chip'}
            onClick={() => setCategoryId(category.idCategory)}
          >
            {category.name}
            <span className="chip-count">
              {categoryCounts.get(category.idCategory) ?? 0}
            </span>
          </button>
        ))}
      </div>

      {loading && <Loading label="Загружаем каталог…" />}

      {!loading && !error && visibleProducts.length === 0 && (
        <EmptyState title="Товары не найдены">
          Попробуйте изменить запрос или выбрать другую категорию.
        </EmptyState>
      )}

      {!loading && visibleProducts.length > 0 && (
        <>
          <div className="results-row">
            <span className="muted">
              Показано {visibleProducts.length} из {data?.products.length ?? 0}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={reload}
              disabled={loading}
            >
              Обновить
            </button>
          </div>

          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.idProduct}
                product={product}
                categoryName={categoryNames.get(product.categoryId)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
