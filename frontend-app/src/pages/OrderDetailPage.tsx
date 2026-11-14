import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { api } from '../api'
import type { Order } from '../api'
import { useAuth } from '../auth/useAuth'
import { Alert, EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatDateTime, formatPrice, plural } from '../lib/format'

interface OrderLocationState {
  justCreated?: boolean
}

export function OrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { user, isAdmin } = useAuth()
  const location = useLocation()
  const state = location.state as OrderLocationState | null
  const isValid = Number.isFinite(orderId) && orderId > 0

  const { data, loading, error, reload } = useAsyncData<Order>(
    () =>
      isValid
        ? api.orders.get(orderId)
        : Promise.reject(new Error('Некорректный номер заказа.')),
    [orderId, isValid],
  )

  if (loading) {
    return <Loading label="Загружаем заказ…" />
  }

  if (error) {
    return (
      <div className="stack">
        <Link className="back-link" to="/orders">
          ← Все заказы
        </Link>
        <ErrorBanner error={error} onRetry={reload} />
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState title="Заказ не найден">
        <Link to="/orders">Вернуться к списку заказов</Link>
      </EmptyState>
    )
  }

  if (!isAdmin && data.userId !== user?.id) {
    return <Navigate to="/forbidden" replace />
  }

  const itemCount = data.orderItems.reduce((sum, item) => sum + item.quantity, 0)
  const total = data.orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  )

  return (
    <div className="stack">
      <Link className="back-link" to="/orders">
        ← Все заказы
      </Link>

      {state?.justCreated && (
        <Alert tone="success">
          Заказ успешно оформлен. Позиции перенесены из корзины.
        </Alert>
      )}

      <div className="page-head">
        <div>
          <p className="eyebrow">Заказ</p>
          <h1>№{data.idOrder}</h1>
          <p className="muted">
            Оформлен {formatDateTime(data.orderDate)} · {itemCount}{' '}
            {plural(itemCount, 'позиция', 'позиции', 'позиций')}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={reload}
          >
            Обновить
          </button>
        </div>
      </div>

      {isAdmin && data.user && (
        <section className="panel">
          <h2>Покупатель</h2>
          <dl className="facts-grid">
            <div>
              <dt>Имя</dt>
              <dd>{data.user.userName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{data.user.email}</dd>
            </div>
            <div>
              <dt>ID пользователя</dt>
              <dd>#{data.user.idUser}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Состав заказа</h2>
        </div>

        {data.orderItems.length === 0 ? (
          <EmptyState title="В заказе нет позиций">
            Позиции не были добавлены. Попробуйте оформить заказ ещё раз.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Цена</th>
                  <th>Количество</th>
                  <th>Сумма</th>
                </tr>
              </thead>
              <tbody>
                {data.orderItems.map((item) => (
                  <tr key={item.idCartItem}>
                    <td>
                      <Link to={`/products/${item.productId}`}>
                        {item.product?.name ?? `Товар #${item.productId}`}
                      </Link>
                    </td>
                    <td>{formatPrice(item.price)}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Итого</th>
                  <th>{formatPrice(total)}</th>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
