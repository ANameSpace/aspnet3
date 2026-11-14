import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import type { Product } from '../api'
import { EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { useAuth } from '../auth/useAuth'
import { useCart } from '../cart/useCart'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatPrice, plural } from '../lib/format'
import { resolveImageUrl } from '../lib/images'

export function ProductPage() {
  const { id } = useParams()
  const productId = Number(id)
  const isValid = Number.isFinite(productId) && productId > 0

  const { data, loading, error, reload } = useAsyncDataProduct(productId, isValid)

  // При обновлении уже загруженного товара не размонтируем карточку:
  // иначе пропадает сообщение об успешной брони.
  if (loading && (!data || data.idProduct !== productId)) {
    return <Loading label="Загружаем товар…" />
  }

  if (error) {
    return (
      <div className="stack">
        <Link className="back-link" to="/">
          ← Вернуться в каталог
        </Link>
        <ErrorBanner error={error} onRetry={reload} />
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState title="Товар не найден">
        Возможно, он был удалён. <Link to="/">Вернуться в каталог</Link>
      </EmptyState>
    )
  }

  return <ProductDetails key={data.idProduct} product={data} onChanged={reload} />
}

function useAsyncDataProduct(productId: number, isValid: boolean) {
  return useAsyncData(
    () =>
      isValid
        ? api.products.get(productId)
        : Promise.reject(new Error('Некорректный идентификатор товара.')),
    [productId, isValid],
  )
}

function ProductDetails({
  product,
  onChanged,
}: {
  product: Product
  onChanged: () => void
}) {
  const { user } = useAuth()
  const { addProduct } = useCart()
  const navigate = useNavigate()

  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [reserving, setReserving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<unknown>(null)

  const image = resolveImageUrl(product.image)
  const available = product.stockQuantity > 0
  const maxQuantity = Math.max(1, product.stockQuantity)

  const changeQuantity = (next: number) => {
    setQuantity(Math.min(maxQuantity, Math.max(1, next)))
  }

  const handleAdd = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/products/${product.idProduct}` } })
      return
    }

    setAdding(true)
    setActionError(null)
    setMessage(null)

    try {
      await addProduct(product, quantity)
      setMessage(`Товар «${product.name}» добавлен в корзину.`)
    } catch (error) {
      setActionError(error)
    } finally {
      setAdding(false)
    }
  }

  const handleReserve = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/products/${product.idProduct}` } })
      return
    }

    setReserving(true)
    setActionError(null)
    setMessage(null)

    try {
      await api.reservations.create({
        productId: product.idProduct,
        userId: user.id,
        quantity,
      })
      setMessage(
        `Забронировано ${quantity} ${plural(quantity, 'штука', 'штуки', 'штук')}. Остаток на складе обновлён.`,
      )
      onChanged()
    } catch (error) {
      setActionError(error)
    } finally {
      setReserving(false)
    }
  }

  return (
    <div className="stack">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Каталог</Link>
        <span>/</span>
        {product.category ? (
          <>
            <span>{product.category.name}</span>
            <span>/</span>
          </>
        ) : null}
        <span className="muted">{product.name}</span>
      </nav>

      <article className="product-detail">
        <div className="product-gallery">
          {image ? (
            <img src={image} alt={product.name} />
          ) : (
            <div className="product-placeholder large" aria-hidden="true">
              {product.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          {!available && <span className="product-flag">Нет в наличии</span>}
        </div>

        <div className="product-info">
          <p className="eyebrow">
            {product.category?.name ?? `Категория #${product.categoryId}`}
          </p>
          <h1>{product.name}</h1>

          <div className="product-price-row">
            <span className="price price-lg">{formatPrice(product.price)}</span>
            <span className={available ? 'stock' : 'stock stock-empty'}>
              {available
                ? `В наличии: ${product.stockQuantity} шт.`
                : 'Нет в наличии'}
            </span>
          </div>

          <p className="product-description">
            {product.description?.trim() || 'Описание товара пока не заполнено.'}
          </p>

          <div className="buy-box">
            <label className="field quantity-field">
              <span className="field-label">Количество</span>
              <div className="quantity-control">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => changeQuantity(quantity - 1)}
                  disabled={!available || quantity <= 1}
                  aria-label="Уменьшить количество"
                >
                  −
                </button>
                <input
                  className="input quantity-input"
                  type="number"
                  min={1}
                  max={maxQuantity}
                  value={quantity}
                  onChange={(event) => changeQuantity(Number(event.target.value) || 1)}
                  disabled={!available}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => changeQuantity(quantity + 1)}
                  disabled={!available || quantity >= maxQuantity}
                  aria-label="Увеличить количество"
                >
                  +
                </button>
              </div>
            </label>

            <div className="buy-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAdd}
                disabled={!available || adding || reserving}
              >
                {adding ? 'Добавляем…' : 'В корзину'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReserve}
                disabled={!available || adding || reserving}
              >
                {reserving ? 'Бронируем…' : 'Забронировать'}
              </button>
            </div>

            {!user && (
              <p className="muted small">
                Для покупки и бронирования нужно{' '}
                <Link to="/login">войти в аккаунт</Link>.
              </p>
            )}

            {message && <div className="alert alert-success">{message}</div>}
            {actionError != null && <ErrorBanner error={actionError} />}
          </div>

          <dl className="product-facts">
            <div>
              <dt>Артикул</dt>
              <dd>#{product.idProduct}</dd>
            </div>
            <div>
              <dt>Категория</dt>
              <dd>{product.category?.name ?? `#${product.categoryId}`}</dd>
            </div>
            <div>
              <dt>Наличие</dt>
              <dd>{available ? `${product.stockQuantity} шт.` : 'ожидается'}</dd>
            </div>
          </dl>
        </div>
      </article>
    </div>
  )
}
