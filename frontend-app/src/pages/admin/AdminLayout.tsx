import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: 'products', label: 'Товары' },
  { to: 'categories', label: 'Категории' },
  { to: 'users', label: 'Пользователи' },
  { to: 'roles', label: 'Роли' },
]

function tabClassName({ isActive }: { isActive: boolean }) {
  return isActive ? 'admin-tab active' : 'admin-tab'
}

export function AdminLayout() {
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">Администрирование</p>
          <h1>Панель управления</h1>
          <p className="muted">
            Справочники и пользователи. Все изменения сразу сохраняются в API.
          </p>
        </div>
      </div>

      <nav className="admin-tabs" aria-label="Разделы админки">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={tabClassName}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  )
}
