import type { ReactNode } from 'react'
import { describeError } from '../lib/errors'

export function Loading({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function ErrorBanner({
  error,
  onRetry,
}: {
  error: unknown
  onRetry?: () => void
}) {
  if (!error) {
    return null
  }

  return (
    <div className="alert alert-error" role="alert">
      <span>{describeError(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  )
}

export function Alert({
  tone = 'info',
  children,
  onClose,
}: {
  tone?: 'info' | 'success' | 'error'
  children: ReactNode
  onClose?: () => void
}) {
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          aria-label="Скрыть сообщение"
        >
          ×
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children && <p className="muted">{children}</p>}
    </div>
  )
}
