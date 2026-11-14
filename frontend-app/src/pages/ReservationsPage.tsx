import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ReservationStatus } from '../api'
import type { Reservation } from '../api'
import { useAuth } from '../auth/useAuth'
import { Alert, EmptyState, ErrorBanner, Loading } from '../components/PageState'
import { Modal } from '../components/Modal'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatDateTime, plural } from '../lib/format'
import { loadAllPages } from '../lib/pagination'

type StatusFilter = 'all' | 'active' | 'cancelled'

function statusLabel(status: Reservation['status']): string {
  return status === ReservationStatus.Active ? 'Активна' : 'Отменена'
}

export function ReservationsPage() {
  const { user, isAdmin } = useAuth()
  const userId = user?.id

  const { data, loading, error, reload } = useAsyncData<Reservation[]>(
    () =>
      loadAllPages<Reservation>((page, pageSize) =>
        api.reservations.list(page, pageSize),
      ),
    [],
  )

  const [filter, setFilter] = useState<StatusFilter>('all')
  const [selected, setSelected] = useState<Reservation | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [actionError, setActionError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const reservations = useMemo(() => {
    const all = data ?? []
    const owned =
      isAdmin || !userId ? all : all.filter((item) => item.userId === userId)

    const filtered = owned.filter((item) => {
      if (filter === 'active') {
        return item.status === ReservationStatus.Active
      }
      if (filter === 'cancelled') {
        return item.status === ReservationStatus.Cancelled
      }
      return true
    })

    return [...filtered].sort(
      (a, b) => Date.parse(b.reservedAt) - Date.parse(a.reservedAt),
    )
  }, [data, isAdmin, userId, filter])

  const handleCancel = async () => {
    if (!selected) {
      return
    }

    setCancelling(true)
    setActionError(null)

    try {
      await api.reservations.cancel(selected.idReservation)
      setNotice(`Резервация #${selected.idReservation} отменена, остаток возвращён.`)
      setSelected(null)
      reload()
    } catch (reason) {
      setActionError(reason)
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">Бронирования</p>
          <h1>{isAdmin ? 'Все резервации' : 'Мои резервации'}</h1>
          <p className="muted">
            Бронирование уменьшает остаток товара на складе, отмена возвращает его.
          </p>
        </div>
        <div className="page-actions">
          <label className="field inline-field">
            <span className="field-label">Статус</span>
            <select
              className="input"
              value={filter}
              onChange={(event) => setFilter(event.target.value as StatusFilter)}
            >
              <option value="all">Все</option>
              <option value="active">Активные</option>
              <option value="cancelled">Отменённые</option>
            </select>
          </label>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={reload}
            disabled={loading}
          >
            Обновить
          </button>
        </div>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {actionError != null && <ErrorBanner error={actionError} />}
      {loading && <Loading label="Загружаем резервации…" />}

      {!loading && !error && reservations.length === 0 && (
        <EmptyState title="Резерваций пока нет">
          Откройте товар в <Link to="/">каталоге</Link> и нажмите
          «Забронировать».
        </EmptyState>
      )}

      {reservations.length > 0 && (
        <div className="reservation-list">
          {reservations.map((reservation) => {
            const active = reservation.status === ReservationStatus.Active
            const canCancel =
              active && (isAdmin || reservation.userId === userId)

            return (
              <article className="reservation-card" key={reservation.idReservation}>
                <header className="order-header">
                  <div>
                    <h2>
                      <Link to={`/products/${reservation.productId}`}>
                        {reservation.product?.name ??
                          `Товар #${reservation.productId}`}
                      </Link>
                    </h2>
                    <p className="muted small">
                      Резервация #{reservation.idReservation} ·{' '}
                      {reservation.quantity}{' '}
                      {plural(
                        reservation.quantity,
                        'штука',
                        'штуки',
                        'штук',
                      )}
                    </p>
                  </div>
                  <span
                    className={
                      active ? 'badge badge-success' : 'badge badge-muted'
                    }
                  >
                    {statusLabel(reservation.status)}
                  </span>
                </header>

                <dl className="facts-grid">
                  <div>
                    <dt>Забронировано</dt>
                    <dd>{formatDateTime(reservation.reservedAt)}</dd>
                  </div>
                  <div>
                    <dt>Закрыто</dt>
                    <dd>{formatDateTime(reservation.closedAt)}</dd>
                  </div>
                  <div>
                    <dt>Заказ</dt>
                    <dd>
                      {reservation.orderId ? (
                        <Link to={`/orders/${reservation.orderId}`}>
                          #{reservation.orderId}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                  {isAdmin && (
                    <div>
                      <dt>Пользователь</dt>
                      <dd>
                        {reservation.user?.userName ?? `#${reservation.userId}`}
                      </dd>
                    </div>
                  )}
                </dl>

                {canCancel && (
                  <footer className="order-footer">
                    <span className="muted small">
                      Отмена вернёт товар на склад.
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setActionError(null)
                        setSelected(reservation)
                      }}
                    >
                      Отменить бронь
                    </button>
                  </footer>
                )}
              </article>
            )
          })}
        </div>
      )}

      {selected && (
        <Modal
          title={`Отменить резервацию #${selected.idReservation}?`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelected(null)}
                disabled={cancelling}
              >
                Нет, оставить
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling ? 'Отменяем…' : 'Отменить бронь'}
              </button>
            </>
          }
        >
          <p>
            {selected.product?.name ?? `Товар #${selected.productId}`} —{' '}
            {selected.quantity}{' '}
            {plural(selected.quantity, 'штука', 'штуки', 'штук')}. После отмены
            товар снова станет доступен для покупки.
          </p>
        </Modal>
      )}
    </div>
  )
}
