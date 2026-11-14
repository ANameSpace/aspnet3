import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../api'
import type { Category } from '../../api'
import { Alert, EmptyState, ErrorBanner, Loading } from '../../components/PageState'
import { Modal } from '../../components/Modal'
import { useAsyncData } from '../../hooks/useAsyncData'
import { plural } from '../../lib/format'
import { loadAllPages } from '../../lib/pagination'

type EditorState = { mode: 'create' } | { mode: 'edit'; category: Category } | null

export function AdminCategoriesPage() {
  const { data, loading, error, reload } = useAsyncData<Category[]>(
    () =>
      loadAllPages<Category>((page, pageSize) =>
        api.categories.list(page, pageSize),
      ),
    [],
  )

  const [editor, setEditor] = useState<EditorState>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const categories = data ?? []

  const handleDelete = async () => {
    if (!deleting) {
      return
    }

    setDeleteBusy(true)
    setDeleteError(null)

    try {
      await api.categories.remove(deleting.idCategory)
      setNotice(`Категория «${deleting.name}» удалена.`)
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
          <h2>Категории</h2>
          <p className="muted small">Название категории — до 32 символов.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setNotice(null)
            setEditor({ mode: 'create' })
          }}
        >
          Добавить категорию
        </button>
      </div>

      {notice && (
        <Alert tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error != null && <ErrorBanner error={error} onRetry={reload} />}
      {loading && <Loading label="Загружаем категории…" />}

      {!loading && !error && categories.length === 0 && (
        <EmptyState title="Категорий пока нет">
          Создайте первую категорию, чтобы добавлять товары.
        </EmptyState>
      )}

      {categories.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Товаров</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.idCategory}>
                  <td>
                    <strong>{category.name}</strong>
                    <div className="muted small">#{category.idCategory}</div>
                  </td>
                  <td>
                    {category.products.length}{' '}
                    {plural(
                      category.products.length,
                      'товар',
                      'товара',
                      'товаров',
                    )}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setNotice(null)
                          setEditor({ mode: 'edit', category })
                        }}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          setDeleteError(null)
                          setDeleting(category)
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editor && (
        <CategoryEditor
          key={editor.mode === 'edit' ? editor.category.idCategory : 'new'}
          category={editor.mode === 'edit' ? editor.category : null}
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
          title={`Удалить категорию «${deleting.name}»?`}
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
            Категория содержит {deleting.products.length}{' '}
            {plural(deleting.products.length, 'товар', 'товара', 'товаров')}.
            Если товары привязаны к ней, API вернёт конфликт — сначала перенесите
            их в другую категорию.
          </p>
          {deleteError != null && <ErrorBanner error={deleteError} />}
        </Modal>
      )}
    </div>
  )
}

function CategoryEditor({
  category,
  onClose,
  onSaved,
}: {
  category: Category | null
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [name, setName] = useState(category?.name ?? '')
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

    setBusy(true)
    try {
      if (category) {
        await api.categories.update(category.idCategory, { name: trimmed })
        onSaved(`Категория «${trimmed}» обновлена.`)
      } else {
        await api.categories.create({ name: trimmed })
        onSaved(`Категория «${trimmed}» создана.`)
      }
    } catch (reason) {
      setApiError(reason)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={category ? `Категория #${category.idCategory}` : 'Новая категория'}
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
            form="category-form"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </>
      }
    >
      <form id="category-form" className="form" onSubmit={handleSubmit}>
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
