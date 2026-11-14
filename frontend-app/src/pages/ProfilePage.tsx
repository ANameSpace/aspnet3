import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import type { User } from '../api'
import { useAuth } from '../auth/useAuth'
import { Alert, ErrorBanner, Loading } from '../components/PageState'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatDate } from '../lib/format'

export function ProfilePage() {
  const { user } = useAuth()
  const userId = user?.id
  const [notice, setNotice] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsyncData<User>(
    () =>
      userId
        ? api.users.get(userId)
        : Promise.reject(new Error('Нужно войти в аккаунт.')),
    [userId],
  )

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">Личный кабинет</p>
          <h1>Профиль</h1>
        </div>
        <div className="page-actions">
          <Link className="btn btn-secondary btn-sm" to="/orders">
            Мои заказы
          </Link>
          <Link className="btn btn-secondary btn-sm" to="/reservations">
            Мои резервации
          </Link>
        </div>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем профиль…" />}

      {!loading && data && (
        <>
          <section className="profile-grid">
            <div className="profile-card">
              <span className="stat-label">Пользователь</span>
              <strong>{data.userName}</strong>
              <span className="muted">{data.email}</span>
            </div>
            <div className="profile-card">
              <span className="stat-label">Роль</span>
              <strong>{data.role?.name ?? user?.role ?? 'User'}</strong>
              <span className={data.isActive ? 'badge badge-user' : 'badge badge-muted'}>
                {data.isActive ? 'Активен' : 'Заблокирован'}
              </span>
            </div>
            <div className="profile-card">
              <span className="stat-label">Заказы</span>
              <strong>{data.orders.length}</strong>
              <span className="muted">
                {data.orders.length > 0
                  ? `Последний: ${formatDate(data.orders[data.orders.length - 1]?.orderDate)}`
                  : 'Пока нет заказов'}
              </span>
            </div>
            <div className="profile-card">
              <span className="stat-label">Корзины</span>
              <strong>{data.carts.length}</strong>
              <span className="muted">Сохраняются на сервере</span>
            </div>
          </section>

          <ProfileForm
            profile={data}
            onSaved={(message) => {
              setNotice(message)
              reload()
            }}
          />
        </>
      )}
    </div>
  )
}

function ProfileForm({
  profile,
  onSaved,
}: {
  profile: User
  onSaved: (message: string) => void
}) {
  const { updateUser } = useAuth()
  const [userName, setUserName] = useState(profile.userName)
  const [email, setEmail] = useState(profile.email)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setError(null)

    const trimmedName = userName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 3 || trimmedName.length > 64) {
      setLocalError('Имя пользователя должно содержать от 3 до 64 символов.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Укажите корректный адрес электронной почты.')
      return
    }

    if (password && (password.length < 8 || password.length > 128)) {
      setLocalError('Новый пароль должен содержать от 8 до 128 символов.')
      return
    }

    setBusy(true)
    try {
      await api.users.update(profile.idUser, {
        userName: trimmedName,
        email: trimmedEmail,
        password: password || null,
        roleId: profile.roleId,
        isActive: profile.isActive,
      })

      const updated = await api.users.get(profile.idUser)
      updateUser({
        id: updated.idUser,
        userName: updated.userName,
        email: updated.email,
        role: updated.role?.name ?? 'User',
      })

      setPassword('')
      onSaved('Данные профиля сохранены.')
    } catch (reason) {
      setError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Редактирование данных</h2>
          <p className="muted small">
            Роль и статус аккаунта может изменить только администратор.
          </p>
        </div>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Имя пользователя</span>
            <input
              className="input"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              required
              minLength={3}
              maxLength={64}
              disabled={busy}
            />
          </label>

          <label className="field">
            <span className="field-label">Электронная почта</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={busy}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Новый пароль</span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={128}
            placeholder="Оставьте пустым, чтобы не менять"
            disabled={busy}
          />
          <span className="field-hint">
            Если менять пароль не нужно, оставьте поле пустым.
          </span>
        </label>

        {localError && (
          <div className="alert alert-error" role="alert">
            {localError}
          </div>
        )}
        {error != null && <ErrorBanner error={error} />}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Сохраняем…' : 'Сохранить изменения'}
          </button>
        </div>
      </form>
    </section>
  )
}
