import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../api'
import type { Category, Product } from '../../api'
import { Alert, EmptyState, ErrorBanner, Loading } from '../../components/PageState'
import { Modal } from '../../components/Modal'
import { useAsyncData } from '../../hooks/useAsyncData'
import { formatPrice } from '../../lib/format'
import { resolveImageUrl } from '../../lib/images'
import { loadAllPages } from '../../lib/pagination'

interface AdminProductsData {
  products: Product[]
  categories: Category[]
}

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; product: Product }
  | null

export function AdminProductsPage() {
  const { data, loading, error, reload } = useAsyncData<AdminProductsData>(
    async () => {
      const [products, categories] = await Promise.all([
        loadAllPages<Product>((page, pageSize) =>
          api.products.list(page, pageSize),
        ),
        loadAllPages<Category>((page, pageSize) =>
          api.categories.list(page, pageSize),
        ),
      ])

      return { products, categories }
    },
    [],
  )

  const [editor, setEditor] = useState<EditorState>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const categories = data?.categories ?? []
  const products = data?.products ?? []

  const handleDelete = async () => {
    if (!deleting) {
      return
    }

    setDeleteBusy(true)
    setDeleteError(null)

    try {
      await api.products.remove(deleting.idProduct)
      setNotice(`Товар «${deleting.name}» удалён.`)
      setDeleting(null)
      reload()
    } catch (reason) {
      setDeleteError(reason)
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="stack">
      <div className="panel-head">
        <div>
          <h2>Товары</h2>
          <p className="muted small">
            Название до 32 символов, описание до 512, цена от 0.1.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setNotice(null)
            setEditor({ mode: 'create' })
          }}
          disabled={categories.length === 0}
          title={
            categories.length === 0
              ? 'Сначала создайте хотя бы одну категорию'
              : undefined
          }
        >
          Добавить товар
        </button>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем товары…" />}

      {!loading && categories.length === 0 && (
        <div className="alert alert-info">
          Для создания товара нужна хотя бы одна категория. Откройте вкладку
          «Категории» и добавьте её.
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <EmptyState title="Товаров пока нет">
          Нажмите «Добавить товар», чтобы создать первый.
        </EmptyState>
      )}

      {products.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th aria-label="Изображение" />
                <th>Название</th>
                <th>Категория</th>
                <th>Цена</th>
                <th>Остаток</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const image = resolveImageUrl(product.image)
                const category = categories.find(
                  (item) => item.idCategory === product.categoryId,
                )

                return (
                  <tr key={product.idProduct}>
                    <td>
                      <div className="table-thumb">
                        {image ? (
                          <img src={image} alt="" />
                        ) : (
                          <span>{product.name.slice(0, 1).toUpperCase()}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <strong>{product.name}</strong>
                      <div className="muted small">#{product.idProduct}</div>
                    </td>
                    <td>{category?.name ?? `#${product.categoryId}`}</td>
                    <td>{formatPrice(product.price)}</td>
                    <td>
                      <span
                        className={
                          product.stockQuantity > 0
                            ? 'stock'
                            : 'stock stock-empty'
                        }
                      >
                        {product.stockQuantity} шт.
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setNotice(null)
                            setEditor({ mode: 'edit', product })
                          }}
                        >
                          Изменить
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeleteError(null)
                            setDeleting(product)
                          }}
                        >
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editor && (
        <ProductEditor
          key={editor.mode === 'edit' ? editor.product.idProduct : 'new'}
          product={editor.mode === 'edit' ? editor.product : null}
          categories={categories}
          onClose={() => setEditor(null)}
          onSaved={(message) => {
            setEditor(null)
            setNotice(message)
            reload()
          }}
        />
      )}

      {deleting && (
        <Modal
          title={`Удалить товар «${deleting.name}»?`}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleting(null)}
                disabled={deleteBusy}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleteBusy}
              >
                {deleteBusy ? 'Удаляем…' : 'Удалить'}
              </button>
            </>
          }
        >
          <p>
            Товар будет удалён без возможности восстановления. Если он входит в
            заказы или резервации, API вернёт конфликт.
          </p>
          {deleteError != null && <ErrorBanner error={deleteError} />}
        </Modal>
      )}
    </div>
  )
}

function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: Product | null
  categories: Category[]
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '0.10')
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : '0',
  )
  const [categoryId, setCategoryId] = useState(
    product ? String(product.categoryId) : String(categories[0]?.idCategory ?? ''),
  )
  const [image, setImage] = useState(product?.image ?? '')

  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<unknown>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setApiError(null)

    const trimmedName = name.trim()
    const priceValue = Number(price.replace(',', '.'))
    const stockValue = Number(stockQuantity)
    const categoryValue = Number(categoryId)

    if (!trimmedName || trimmedName.length > 32) {
      setLocalError('Название должно содержать от 1 до 32 символов.')
      return
    }

    if (description.length > 512) {
      setLocalError('Описание не должно превышать 512 символов.')
      return
    }

    if (!Number.isFinite(priceValue) || priceValue < 0.1) {
      setLocalError('Цена должна быть числом не меньше 0.1.')
      return
    }

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setLocalError('Остаток должен быть целым неотрицательным числом.')
      return
    }

    if (!Number.isInteger(categoryValue) || categoryValue <= 0) {
      setLocalError('Выберите категорию.')
      return
    }

    const payload = {
      name: trimmedName,
      description: description.trim() || null,
      price: priceValue,
      stockQuantity: stockValue,
      categoryId: categoryValue,
      image: image.trim() || null,
    }

    setBusy(true)
    try {
      if (product) {
        await api.products.update(product.idProduct, payload)
        onSaved(`Товар «${trimmedName}» обновлён.`)
      } else {
        await api.products.create(payload)
        onSaved(`Товар «${trimmedName}» создан.`)
      }
    } catch (reason) {
      setApiError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={product ? `Товар #${product.idProduct}` : 'Новый товар'}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            Отмена
          </button>
          <button
            type="submit"
            form="product-form"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </>
      }
    >
      <form id="product-form" className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Название</span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
            required
            disabled={busy}
          />
        </label>

        <label className="field">
          <span className="field-label">Описание</span>
          <textarea
            className="input textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={512}
            rows={4}
            disabled={busy}
          />
          <span className="field-hint">{description.length} / 512</span>
        </label>

        <div className="form-grid">
          <label className="field">
            <span className="field-label">Цена, ₽</span>
            <input
              className="input"
              type="number"
              min={0.1}
              step={0.01}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
              disabled={busy}
            />
          </label>

          <label className="field">
            <span className="field-label">Остаток на складе</span>
            <input
              className="input"
              type="number"
              min={0}
              step={1}
              value={stockQuantity}
              onChange={(event) => setStockQuantity(event.target.value)}
              required
              disabled={busy}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Категория</span>
          <select
            className="input"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
            disabled={busy}
          >
            <option value="" disabled>
              Выберите категорию
            </option>
            {categories.map((category) => (
              <option key={category.idCategory} value={category.idCategory}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Изображение</span>
          <input
            className="input"
            value={image}
            onChange={(event) => setImage(event.target.value)}
            maxLength={256}
            placeholder="images/products/file.jpg или https://…"
            disabled={busy}
          />
          <span className="field-hint">
            Можно указать путь относительно wwwroot API или полный URL.
          </span>
        </label>

        {image.trim() && resolveImageUrl(image) && (
          <div className="image-preview">
            <img src={resolveImageUrl(image) ?? ''} alt="Предпросмотр" />
          </div>
        )}

        {localError && (
          <div className="alert alert-error" role="alert">
            {localError}
          </div>
        )}
        {apiError != null && <ErrorBanner error={apiError} />}
      </form>
    </Modal>
  )
}
