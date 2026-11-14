import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { API_BASE_URL } from '../api'
import { useAuth } from '../auth/useAuth'
import { useCart } from '../cart/useCart'

function navClassName({ isActive }: { isActive: boolean }) {
  return isActive ? 'nav-link active' : 'nav-link'
}

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="PSite3 Shop — на главную">
            <span className="brand-mark">P3</span>
            <span className="brand-text">
              PSite3 <span>Shop</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Основная навигация">
            <NavLink to="/" end className={navClassName}>
              Каталог
            </NavLink>
            {user && (
              <>
                <NavLink to="/cart" className={navClassName}>
                  Корзина
                  {itemCount > 0 && <span className="nav-badge">{itemCount}</span>}
                </NavLink>
                <NavLink to="/orders" className={navClassName}>
                  Заказы
                </NavLink>
                <NavLink to="/reservations" className={navClassName}>
                  Резервации
                </NavLink>
                <NavLink to="/profile" className={navClassName}>
                  Профиль
                </NavLink>
              </>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navClassName}>
                Админка
              </NavLink>
            )}
          </nav>

          <div className="header-user">
            {user ? (
              <>
                <div className="user-chip">
                  <span className="user-name">{user.userName}</span>
                  <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                >
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm" to="/login">
                  Войти
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container page">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>PSite3 — учебный магазин на ASP.NET Core + React</span>
          <span className="muted">API: {API_BASE_URL}</span>
        </div>
      </footer>
    </div>
  )
}
