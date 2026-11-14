import { Link } from 'react-router-dom'

export function ForbiddenPage() {
  return (
    <div className="error-page">
      <span className="error-code">403</span>
      <h1>Доступ запрещён</h1>
      <p className="muted">
        У вашей учётной записи нет прав на эту страницу. Если вы считаете, что это
        ошибка, обратитесь к администратору.
      </p>
      <div className="error-actions">
        <Link className="btn btn-primary" to="/">
          Вернуться в каталог
        </Link>
        <Link className="btn btn-secondary" to="/profile">
          Открыть профиль
        </Link>
      </div>
    </div>
  )
}
