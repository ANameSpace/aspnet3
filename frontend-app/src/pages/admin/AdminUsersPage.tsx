import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../api'
import type { Role, User } from '../../api'
import { useAuth } from '../../auth/useAuth'
import { Alert, EmptyState, ErrorBanner, Loading } from '../../components/PageState'
import { Modal } from '../../components/Modal'
import { useAsyncData } from '../../hooks/useAsyncData'
import { loadAllPages } from '../../lib/pagination'

interface AdminUsersData {
  users: User[]
  roles: Role[]
}

type EditorState = { mode: 'create' } | { mode: 'edit'; user: User } | null

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()

  const { data, loading, error, reload } = useAsyncData<AdminUsersData>(
    async () => {
      const [users, roles] = await Promise.all([
        loadAllPages<User>((page, pageSize) => api.users.list(page, pageSize)),
        loadAllPages<Role>((page, pageSize) => api.roles.list(page, pageSize)),
      ])

      return { users, roles }
    },
    [],
  )

  const [editor, setEditor] = useState<EditorState>(null)
  const [deleting, setDeleting] = useState<User | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const users = data?.users ?? []
  const roles = data?.roles ?? []

  const roleName = (user: User) =>
    user.role?.name ??
    roles.find((role) => role.idRole === user.roleId)?.name ??
    '—'

  const handleDelete = async () => {
    if (!deleting) {
      return
    }

    setDeleteBusy(true)
    setDeleteError(null)

    try {
      await api.users.remove(deleting.idUser)
      setNotice(`Пользователь «${deleting.userName}» удалён.`)
      setDeleting(null)
      reload()
    } catch (reason) {
      setDeleteError(reason)
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="stack">
      <div className="panel-head">
        <div>
          <h2>Пользователи</h2>
          <p className="muted small">
            Роль и активность своего аккаунта менять нельзя — это защита от
            потери доступа.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setNotice(null)
            setEditor({ mode: 'create' })
          }}
          disabled={roles.length === 0}
          title={
            roles.length === 0 ? 'Сначала создайте хотя бы одну роль' : undefined
          }
        >
          Добавить пользователя
        </button>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем пользователей…" />}

      {!loading && roles.length === 0 && (
        <div className="alert alert-info">
          Для создания пользователя нужна хотя бы одна роль. Откройте вкладку
          «Роли».
        </div>
      )}

      {!loading && !error && users.length === 0 && (
        <EmptyState title="Пользователей пока нет" />
      )}

      {users.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Пользователь</th>
                <th>Email</th>
                <th>Роль</th>
                <th>Статус</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isSelf = currentUser?.id === user.idUser

                return (
                  <tr key={user.idUser}>
                    <td>
                      <strong>{user.userName}</strong>
                      <div className="muted small">
                        #{user.idUser}
                        {isSelf ? ' · это вы' : ''}
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span
                        className={
                          roleName(user) === 'Admin'
                            ? 'badge badge-admin'
                            : 'badge badge-user'
                        }
                      >
                        {roleName(user)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          user.isActive ? 'badge badge-success' : 'badge badge-muted'
                        }
                      >
                        {user.isActive ? 'Активен' : 'Заблокирован'}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setNotice(null)
                            setEditor({ mode: 'edit', user })
                          }}
                        >
                          Изменить
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeleteError(null)
                            setDeleting(user)
                          }}
                          disabled={isSelf}
                          title={
                            isSelf
                              ? 'Нельзя удалить собственный аккаунт'
                              : undefined
                          }
                        >
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editor && (
        <UserEditor
          key={editor.mode === 'edit' ? editor.user.idUser : 'new'}
          user={editor.mode === 'edit' ? editor.user : null}
          roles={roles}
          isSelf={
            editor.mode === 'edit' &&
            currentUser?.id === editor.user.idUser
          }
          onClose={() => setEditor(null)}
          onSaved={(message) => {
            setEditor(null)
            setNotice(message)
            reload()
          }}
        />
      )}

      {deleting && (
        <Modal
          title={`Удалить пользователя «${deleting.userName}»?`}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleting(null)}
                disabled={deleteBusy}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleteBusy}
              >
                {deleteBusy ? 'Удаляем…' : 'Удалить'}
              </button>
            </>
          }
        >
          <p>
            Аккаунт и связанные с ним данные будут удалены. Если у пользователя
            есть заказы, API вернёт конфликт.
          </p>
          {deleteError != null && <ErrorBanner error={deleteError} />}
        </Modal>
      )}
    </div>
  )
}

function UserEditor({
  user,
  roles,
  isSelf,
  onClose,
  onSaved,
}: {
  user: User | null
  roles: Role[]
  isSelf: boolean
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const { user: authUser, updateUser } = useAuth()

  const defaultRoleId =
    user?.roleId ??
    roles.find((role) => role.name === 'User')?.idRole ??
    roles[0]?.idRole ??
    0

  const [userName, setUserName] = useState(user?.userName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [password, setPassword] = useState('')
  const [roleId, setRoleId] = useState(String(defaultRoleId))
  const [isActive, setIsActive] = useState(user?.isActive ?? true)

  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<unknown>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setApiError(null)

    const trimmedName = userName.trim()
    const trimmedEmail = email.trim()
    const roleValue = Number(roleId)

    if (trimmedName.length < 3 || trimmedName.length > 64) {
      setLocalError('Имя пользователя должно содержать от 3 до 64 символов.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Укажите корректный адрес электронной почты.')
      return
    }

    if (!user && (password.length < 8 || password.length > 128)) {
      setLocalError('Пароль должен содержать от 8 до 128 символов.')
      return
    }

    if (password && (password.length < 8 || password.length > 128)) {
      setLocalError('Пароль должен содержать от 8 до 128 символов.')
      return
    }

    if (!Number.isInteger(roleValue) || roleValue <= 0) {
      setLocalError('Выберите роль.')
      return
    }

    setBusy(true)
    try {
      if (user) {
        await api.users.update(user.idUser, {
          userName: trimmedName,
          email: trimmedEmail,
          password: password || null,
          roleId: roleValue,
          isActive,
        })

        if (authUser && authUser.id === user.idUser) {
          updateUser({
            ...authUser,
            userName: trimmedName,
            email: trimmedEmail,
            role:
              roles.find((role) => role.idRole === roleValue)?.name ??
              authUser.role,
          })
        }

        onSaved(`Пользователь «${trimmedName}» обновлён.`)
      } else {
        await api.users.create({
          userName: trimmedName,
          email: trimmedEmail,
          password,
          roleId: roleValue,
          isActive,
        })
        onSaved(`Пользователь «${trimmedName}» создан.`)
      }
    } catch (reason) {
      setApiError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={user ? `Пользователь #${user.idUser}` : 'Новый пользователь'}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            Отмена
          </button>
          <button
            type="submit"
            form="user-form"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Имя пользователя</span>
            <input
              className="input"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              minLength={3}
              maxLength={64}
              required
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
          <span className="field-label">
            {user ? 'Новый пароль' : 'Пароль'}
          </span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={128}
            required={!user}
            placeholder={user ? 'Оставьте пустым, чтобы не менять' : undefined}
            disabled={busy}
          />
        </label>

        <div className="form-grid">
          <label className="field">
            <span className="field-label">Роль</span>
            <select
              className="input"
              value={roleId}
              onChange={(event) => setRoleId(event.target.value)}
              required
              disabled={busy || isSelf}
            >
              <option value="" disabled>
                Выберите роль
              </option>
              {roles.map((role) => (
                <option key={role.idRole} value={role.idRole}>
                  {role.name}
                </option>
              ))}
            </select>
            {isSelf && (
              <span className="field-hint">
                Свою роль изменить нельзя.
              </span>
            )}
          </label>

          <label className="field checkbox-field">
            <span className="field-label">Статус</span>
            <span className="checkbox-row">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                disabled={busy || isSelf}
              />
              <span>Активен</span>
            </span>
            {isSelf && (
              <span className="field-hint">
                Свой статус изменить нельзя.
              </span>
            )}
          </label>
        </div>

        {localError && (
          <div className="alert alert-error" role="alert">
            {localError}
          </div>
        )}
        {apiError != null && <ErrorBanner error={apiError} />}
      </form>
    </Modal>
  )
}
