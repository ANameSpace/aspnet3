import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ProductSummary } from '../api'
import { useAuth } from '../auth/useAuth'
import { useCart } from '../cart/useCart'
import { describeError } from '../lib/errors'
import { formatPrice } from '../lib/format'
import { resolveImageUrl } from '../lib/images'

export function ProductCard({
  product,
  categoryName,
}: {
  product: ProductSummary
  categoryName?: string
}) {
  const { user } = useAuth()
  const { addProduct } = useCart()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  const image = resolveImageUrl(product.image)
  const available = product.stockQuantity > 0

  const handleAdd = async () => {
    if (!user) {
      navigate('/login', {
        state: { from: `/products/${product.idProduct}` },
      })
      return
    }

    setBusy(true)
    setMessage(null)

    try {
      await addProduct(product, 1)
      setFailed(false)
      setMessage('Добавлено в корзину')
    } catch (error) {
      setFailed(true)
      setMessage(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="product-card">
      <Link to={`/products/${product.idProduct}`} className="product-media">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" />
        ) : (
          <span className="product-placeholder" aria-hidden="true">
            {product.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        {!available && <span className="product-flag">Нет в наличии</span>}
      </Link>

      <div className="product-body">
        <span className="product-category">
          {categoryName ?? `Категория #${product.categoryId}`}
        </span>
        <h3>
          <Link to={`/products/${product.idProduct}`}>{product.name}</Link>
        </h3>
        <div className="product-meta">
          <span className="price">{formatPrice(product.price)}</span>
          <span className={available ? 'stock' : 'stock stock-empty'}>
            {product.stockQuantity} шт.
          </span>
        </div>
        <div className="product-actions">
          <Link
            className="btn btn-secondary btn-sm"
            to={`/products/${product.idProduct}`}
          >
            Подробнее
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleAdd}
            disabled={busy || !available}
          >
            {busy ? 'Добавляем…' : 'В корзину'}
          </button>
        </div>
        {message && (
          <p className={failed ? 'inline-error' : 'inline-success'}>{message}</p>
        )}
      </div>
    </article>
  )
}
