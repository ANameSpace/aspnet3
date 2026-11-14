import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="error-page">
      <span className="error-code">404</span>
      <h1>Страница не найдена</h1>
      <p className="muted">
        Возможно, ссылка устарела или страница была удалена.
      </p>
      <div className="error-actions">
        <Link className="btn btn-primary" to="/">
          Перейти в каталог
        </Link>
        <Link className="btn btn-secondary" to="/orders">
          Мои заказы
        </Link>
      </div>
    </div>
  )
}
