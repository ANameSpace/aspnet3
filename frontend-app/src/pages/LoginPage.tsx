import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { isApiError } from '../api'
import { useAuth } from '../auth/useAuth'
import { describeError } from '../lib/errors'

interface LoginLocationState {
  from?: string
}

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LoginLocationState | null
  const from = state?.from && state.from !== '/login' ? state.from : '/'

  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) {
      return
    }

    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1))
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [cooldown])

  if (user) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)

    try {
      await login({ userName: userName.trim(), password })
      navigate(from, { replace: true })
    } catch (reason) {
      setError(reason)

      if (isApiError(reason) && reason.status === 429) {
        setCooldown(reason.retryAfterSeconds ?? 60)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-card">
        <p className="eyebrow">Вход в аккаунт</p>
        <h1>С возвращением</h1>
        <p className="muted">
          Войдите, чтобы оформлять заказы, бронировать товары и видеть историю
          покупок.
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
              disabled={busy || cooldown > 0}
            />
          </label>

          <label className="field">
            <span className="field-label">Пароль</span>
            <input
              className="input"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              disabled={busy || cooldown > 0}
            />
          </label>

          {error != null && (
            <div className="alert alert-error" role="alert">
              {describeError(error)}
              {cooldown > 0 && (
                <span className="alert-note">
                  Повторить можно через {cooldown} с.
                </span>
              )}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={busy || cooldown > 0}
          >
            {busy ? 'Входим…' : cooldown > 0 ? `Подождите ${cooldown} с.` : 'Войти'}
          </button>
        </form>

        <p className="auth-switch">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
      </section>

      <aside className="auth-aside">
        <h2>Что внутри</h2>
        <ul className="feature-list">
          <li>Каталог с поиском, категориями и остатками на складе.</li>
          <li>Корзина и оформление заказа в несколько действий.</li>
          <li>Бронирование товаров с уменьшением остатка.</li>
          <li>Личный кабинет и история заказов.</li>
        </ul>
        <p className="muted small">
          Администраторы дополнительно получают доступ к управлению товарами,
          категориями, пользователями и ролями.
        </p>
      </aside>
    </div>
  )
}
