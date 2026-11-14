import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { CartItem } from '../api'
import { useCart } from '../cart/useCart'
import { EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { Modal } from '../components/Modal'
import { describeError } from '../lib/errors'
import { formatPrice, plural } from '../lib/format'
import { resolveImageUrl } from '../lib/images'

export function CartPage() {
  const {
    cart,
    loading,
    error,
    itemCount,
    total,
    refresh,
    updateQuantity,
    removeItem,
    clear,
    checkout,
  } = useCart()
  const navigate = useNavigate()

  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [actionError, setActionError] = useState<unknown>(null)

  const items = cart?.cartItems ?? []

  const handleCheckout = async () => {
    setCheckoutBusy(true)
    setActionError(null)

    try {
      const order = await checkout()
      navigate(`/orders/${order.idOrder}`, { state: { justCreated: true } })
    } catch (reason) {
      setActionError(reason)
    } finally {
      setCheckoutBusy(false)
    }
  }

  const handleClear = async () => {
    setClearing(true)
    setActionError(null)

    try {
      await clear()
      setConfirmClear(false)
    } catch (reason) {
      setActionError(reason)
    } finally {
      setClearing(false)
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">Покупки</p>
          <h1>Корзина</h1>
          <p className="muted">
            {itemCount > 0
              ? `${itemCount} ${plural(itemCount, 'товар', 'товара', 'товаров')} к оформлению`
              : 'Добавьте товары из каталога'}
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-secondary btn-sm" to="/">
            Продолжить покупки
          </Link>
        </div>
      </div>

      {error != null && <ErrorBanner error={error} onRetry={refresh} />}
      {actionError != null && <ErrorBanner error={actionError} />}

      {loading && !cart && <Loading label="Загружаем корзину…" />}

      {!loading && items.length === 0 && (
        <EmptyState title="Корзина пуста">
          Перейдите в <Link to="/">каталог</Link> и добавьте что-нибудь.
        </EmptyState>
      )}

      {items.length > 0 && (
        <div className="cart-layout">
          <section className="cart-list">
            {items.map((item) => (
              <CartRow
                key={item.idCartItem}
                item={item}
                onChangeQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </section>

          <aside className="cart-summary">
            <h2>Итого</h2>
            <div className="summary-row">
              <span>Товаров</span>
              <strong>{itemCount}</strong>
            </div>
            <div className="summary-row">
              <span>Стоимость</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            <div className="summary-row summary-total">
              <span>К оплате</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={handleCheckout}
              disabled={checkoutBusy || clearing}
            >
              {checkoutBusy ? 'Оформляем заказ…' : 'Оформить заказ'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => setConfirmClear(true)}
              disabled={checkoutBusy || clearing}
            >
              Очистить корзину
            </button>

            <p className="muted small">
              Заказ создаётся на сервере, позиции переносятся из корзины, после
              чего корзина очищается.
            </p>
          </aside>
        </div>
      )}

      {confirmClear && (
        <Modal
          title="Очистить корзину?"
          onClose={() => setConfirmClear(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmClear(false)}
                disabled={clearing}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleClear}
                disabled={clearing}
              >
                {clearing ? 'Очищаем…' : 'Очистить'}
              </button>
            </>
          }
        >
          <p>
            Будут удалены все {itemCount}{' '}
            {plural(itemCount, 'позиция', 'позиции', 'позиций')} из корзины. Это
            действие нельзя отменить.
          </p>
        </Modal>
      )}
    </div>
  )
}

function CartRow({
  item,
  onChangeQuantity,
  onRemove,
}: {
  item: CartItem
  onChangeQuantity: (cartItemId: number, quantity: number) => Promise<void>
  onRemove: (cartItemId: number) => Promise<void>
}) {
  const [draft, setDraft] = useState(String(item.quantity))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    setDraft(String(item.quantity))
  }, [item.quantity])

  const maxQuantity = item.product?.stockQuantity ?? Number.POSITIVE_INFINITY
  const image = resolveImageUrl(item.product?.image)
  const price = item.product?.price ?? 0

  const commit = async (next: number) => {
    if (!Number.isFinite(next) || next < 1) {
      setDraft(String(item.quantity))
      return
    }

    if (next === item.quantity) {
      setDraft(String(item.quantity))
      return
    }

    setBusy(true)
    setError(null)

    try {
      await onChangeQuantity(item.idCartItem, next)
    } catch (reason) {
      setError(reason)
      setDraft(String(item.quantity))
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    setBusy(true)
    setError(null)

    try {
      await onRemove(item.idCartItem)
    } catch (reason) {
      setError(reason)
      setBusy(false)
    }
  }

  return (
    <article className="cart-item">
      <Link
        className="cart-item-media"
        to={`/products/${item.productId}`}
        aria-label={item.product?.name ?? `Товар #${item.productId}`}
      >
        {image ? (
          <img src={image} alt={item.product?.name ?? ''} />
        ) : (
          <span className="product-placeholder" aria-hidden="true">
            {(item.product?.name ?? '?').slice(0, 1).toUpperCase()}
          </span>
        )}
      </Link>

      <div className="cart-item-body">
        <div>
          <h2>
            <Link to={`/products/${item.productId}`}>
              {item.product?.name ?? `Товар #${item.productId}`}
            </Link>
          </h2>
          <p className="muted small">
            Цена: {formatPrice(price)} · В наличии:{' '}
            {item.product?.stockQuantity ?? '—'} шт.
          </p>
        </div>

        <div className="cart-item-controls">
          <div className="quantity-control">
            <button
              type="button"
              className="icon-btn"
              onClick={() => commit(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label="Уменьшить количество"
            >
              −
            </button>
            <input
              className="input quantity-input"
              type="number"
              min={1}
              max={Number.isFinite(maxQuantity) ? maxQuantity : undefined}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => commit(Number(draft))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.currentTarget.blur()
                }
              }}
              disabled={busy}
              aria-label="Количество"
            />
            <button
              type="button"
              className="icon-btn"
              onClick={() => commit(item.quantity + 1)}
              disabled={busy || item.quantity >= maxQuantity}
              aria-label="Увеличить количество"
            >
              +
            </button>
          </div>

          <strong className="cart-line-total">
            {formatPrice(price * item.quantity)}
          </strong>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleRemove}
            disabled={busy}
          >
            Удалить
          </button>
        </div>

        {error != null && (
          <div className="alert alert-error" role="alert">
            {describeError(error)}
          </div>
        )}
      </div>
    </article>
  )
}
