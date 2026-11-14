import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { ErrorBanner } from '../components/PageState'

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<unknown>(null)

  if (user) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setApiError(null)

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

    if (password.length < 8 || password.length > 128) {
      setLocalError('Пароль должен содержать от 8 до 128 символов.')
      return
    }

    if (password !== confirm) {
      setLocalError('Пароли не совпадают.')
      return
    }

    setBusy(true)
    try {
      await register({
        userName: trimmedName,
        email: trimmedEmail,
        password,
      })
      navigate('/', { replace: true })
    } catch (reason) {
      setApiError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-card">
        <p className="eyebrow">Новый аккаунт</p>
        <h1>Регистрация</h1>
        <p className="muted">
          Создайте аккаунт покупателя. Роль <strong>User</strong> назначается
          автоматически, права администратора выдаёт другой администратор.
        </p>

        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Имя пользователя</span>
            <input
              className="input"
              name="userName"
              autoComplete="username"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              required
              minLength={3}
              maxLength={64}
              disabled={busy}
            />
            <span className="field-hint">От 3 до 64 символов.</span>
          </label>

          <label className="field">
            <span className="field-label">Электронная почта</span>
            <input
              className="input"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={busy}
            />
          </label>

          <div className="form-grid">
            <label className="field">
              <span className="field-label">Пароль</span>
              <input
                className="input"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                maxLength={128}
                disabled={busy}
              />
              <span className="field-hint">Не менее 8 символов.</span>
            </label>

            <label className="field">
              <span className="field-label">Повторите пароль</span>
              <input
                className="input"
                name="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
                minLength={8}
                maxLength={128}
                disabled={busy}
              />
            </label>
          </div>

          {localError && (
            <div className="alert alert-error" role="alert">
              {localError}
            </div>
          )}
          {apiError != null && <ErrorBanner error={apiError} />}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={busy}
          >
            {busy ? 'Создаём аккаунт…' : 'Создать аккаунт'}
          </button>
        </form>

        <p className="auth-switch">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </section>

      <aside className="auth-aside">
        <h2>После регистрации</h2>
        <ul className="feature-list">
          <li>Корзина сохраняется на сервере и доступна с любого устройства.</li>
          <li>Заказы и бронирования отображаются в личном кабинете.</li>
          <li>Данные профиля можно изменить в любой момент.</li>
        </ul>
      </aside>
    </div>
  )
}
