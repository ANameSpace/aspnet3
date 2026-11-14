import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../api'
import type { Role } from '../../api'
import { Alert, EmptyState, ErrorBanner, Loading } from '../../components/PageState'
import { Modal } from '../../components/Modal'
import { useAsyncData } from '../../hooks/useAsyncData'
import { plural } from '../../lib/format'
import { loadAllPages } from '../../lib/pagination'

type EditorState = { mode: 'create' } | { mode: 'edit'; role: Role } | null

function isSystemRole(role: Role): boolean {
  return role.name === 'Admin' || role.name === 'User'
}

export function AdminRolesPage() {
  const { data, loading, error, reload } = useAsyncData<Role[]>(
    () =>
      loadAllPages<Role>((page, pageSize) => api.roles.list(page, pageSize)),
    [],
  )

  const [editor, setEditor] = useState<EditorState>(null)
  const [deleting, setDeleting] = useState<Role | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const roles = data ?? []

  const handleDelete = async () => {
    if (!deleting) {
      return
    }

    setDeleteBusy(true)
    setDeleteError(null)

    try {
      await api.roles.remove(deleting.idRole)
      setNotice(`Роль «${deleting.name}» удалена.`)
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
          <h2>Роли</h2>
          <p className="muted small">
            Системные роли Admin и User защищены от переименования и удаления.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setNotice(null)
            setEditor({ mode: 'create' })
          }}
        >
          Добавить роль
        </button>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем роли…" />}

      {!loading && !error && roles.length === 0 && (
        <EmptyState title="Ролей пока нет" />
      )}

      {roles.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Пользователей</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => {
                const system = isSystemRole(role)

                return (
                  <tr key={role.idRole}>
                    <td>
                      <strong>{role.name}</strong>
                      <div className="muted small">
                        #{role.idRole}
                        {system ? ' · системная' : ''}
                      </div>
                    </td>
                    <td>
                      {role.users.length}{' '}
                      {plural(
                        role.users.length,
                        'пользователь',
                        'пользователя',
                        'пользователей',
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setNotice(null)
                            setEditor({ mode: 'edit', role })
                          }}
                          disabled={system}
                          title={
                            system
                              ? 'Системную роль нельзя переименовать'
                              : undefined
                          }
                        >
                          Изменить
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeleteError(null)
                            setDeleting(role)
                          }}
                          disabled={system || role.users.length > 0}
                          title={
                            system
                              ? 'Системную роль нельзя удалить'
                              : role.users.length > 0
                                ? 'Сначала переназначьте пользователей'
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
        <RoleEditor
          key={editor.mode === 'edit' ? editor.role.idRole : 'new'}
          role={editor.mode === 'edit' ? editor.role : null}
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
          title={`Удалить роль «${deleting.name}»?`}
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
          <p>Роль будет удалена без возможности восстановления.</p>
          {deleteError != null && <ErrorBanner error={deleteError} />}
        </Modal>
      )}
    </div>
  )
}

function RoleEditor({
  role,
  onClose,
  onSaved,
}: {
  role: Role | null
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [name, setName] = useState(role?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<unknown>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)
    setApiError(null)

    const trimmed = name.trim()
    if (!trimmed || trimmed.length > 32) {
      setLocalError('Название должно содержать от 1 до 32 символов.')
      return
    }

    if (trimmed === 'Admin' || trimmed === 'User') {
      setLocalError('Имена Admin и User зарезервированы системой.')
      return
    }

    setBusy(true)
    try {
      if (role) {
        await api.roles.update(role.idRole, { name: trimmed })
        onSaved(`Роль «${trimmed}» обновлена.`)
      } else {
        await api.roles.create({ name: trimmed })
        onSaved(`Роль «${trimmed}» создана.`)
      }
    } catch (reason) {
      setApiError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={role ? `Роль #${role.idRole}` : 'Новая роль'}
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
            form="role-form"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </>
      }
    >
      <form id="role-form" className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Название</span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
            required
            disabled={busy}
          />
        </label>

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
