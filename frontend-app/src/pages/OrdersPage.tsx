import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import type { Order } from '../api'
import { useAuth } from '../auth/useAuth'
import { EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatDateTime, formatPrice, plural } from '../lib/format'
import { loadAllPages } from '../lib/pagination'

export function OrdersPage() {
  const { user, isAdmin } = useAuth()
  const userId = user?.id

  const { data, loading, error, reload } = useAsyncData<Order[]>(
    () => loadAllPages<Order>((page, pageSize) => api.orders.list(page, pageSize)),
    [],
  )

  const orders = useMemo(() => {
    const all = data ?? []
    const filtered =
      isAdmin || !userId ? all : all.filter((order) => order.userId === userId)

    return [...filtered].sort((a, b) => {
      const left = a.orderDate ? Date.parse(a.orderDate) : 0
      const right = b.orderDate ? Date.parse(b.orderDate) : 0
      return right - left
    })
  }, [data, isAdmin, userId])

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">История покупок</p>
          <h1>{isAdmin ? 'Все заказы' : 'Мои заказы'}</h1>
          <p className="muted">
            {isAdmin
              ? 'Администратор видит заказы всех пользователей.'
              : 'Здесь отображаются только ваши заказы.'}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={reload}
            disabled={loading}
          >
            Обновить
          </button>
          <Link className="btn btn-primary btn-sm" to="/">
            В каталог
          </Link>
        </div>
      </div>

      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем заказы…" />}

      {!loading && !error && orders.length === 0 && (
        <EmptyState title="Заказов пока нет">
          Оформите первый заказ из <Link to="/cart">корзины</Link>.
        </EmptyState>
      )}

      {orders.length > 0 && (
        <div className="order-list">
          {orders.map((order) => {
            const itemCount = order.orderItems.reduce(
              (sum, item) => sum + item.quantity,
              0,
            )
            const total = order.orderItems.reduce(
              (sum, item) => sum + item.price * item.quantity,
              0,
            )

            return (
              <article className="order-card" key={order.idOrder}>
                <header className="order-header">
                  <div>
                    <h2>
                      <Link to={`/orders/${order.idOrder}`}>
                        Заказ #{order.idOrder}
                      </Link>
                    </h2>
                    <p className="muted small">
                      {formatDateTime(order.orderDate)}
                      {isAdmin && order.user
                        ? ` · ${order.user.userName} (${order.user.email})`
                        : ''}
                    </p>
                  </div>
                  <span className="badge badge-user">
                    {itemCount} {plural(itemCount, 'позиция', 'позиции', 'позиций')}
                  </span>
                </header>

                <ul className="order-items-preview">
                  {order.orderItems.slice(0, 4).map((item) => (
                    <li key={item.idCartItem}>
                      <span>
                        {item.product?.name ?? `Товар #${item.productId}`}
                      </span>
                      <span className="muted">
                        {item.quantity} × {formatPrice(item.price)}
                      </span>
                    </li>
                  ))}
                  {order.orderItems.length > 4 && (
                    <li className="muted">
                      …и ещё {order.orderItems.length - 4}{' '}
                      {plural(order.orderItems.length - 4, 'позиция', 'позиции', 'позиций')}
                    </li>
                  )}
                  {order.orderItems.length === 0 && (
                    <li className="muted">В заказе пока нет позиций.</li>
                  )}
                </ul>

                <footer className="order-footer">
                  <strong>{formatPrice(total)}</strong>
                  <Link
                    className="btn btn-secondary btn-sm"
                    to={`/orders/${order.idOrder}`}
                  >
                    Открыть заказ
                  </Link>
                </footer>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
