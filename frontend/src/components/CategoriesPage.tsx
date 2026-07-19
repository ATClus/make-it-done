import { useEffect, useState, type FormEvent } from 'react'
import type { AuthUser } from '../api/auth'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type Category,
} from '../api/categories'

type FormState = {
  name: string
  description: string
}

const emptyForm: FormState = {
  name: '',
  description: '',
}

export function CategoriesPage({
  user,
  onLogout,
  onOpenTasks,
}: {
  user: AuthUser
  onLogout: () => void
  onOpenTasks: () => void
}) {
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const categoryList = await listCategories()
        if (!active) return
        setCategories(categoryList)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [])

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  function startEdit(category: Category) {
    setEditingId(category.id)
    setForm({
      name: category.name,
      description: category.description || '',
    })
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
    }

    try {
      if (editingId) {
        const updated = await updateCategory(editingId, payload)
        setCategories((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.name.localeCompare(b.name)),
        )
      } else {
        const created = await createCategory(payload)
        setCategories((current) =>
          [...current, created].sort((a, b) => a.name.localeCompare(b.name)),
        )
      }
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(category: Category) {
    const confirmed = window.confirm(
      `Excluir a categoria "${category.name}"? As tarefas vinculadas ficarão sem categoria.`,
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteCategory(category.id)
      setCategories((current) =>
        current.filter((item) => item.id !== category.id),
      )
      if (editingId === category.id) resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  return (
    <main className="page page-wide">
      <header className="topbar">
        <div className="brand">
          <h1>Make It Done</h1>
          <p>Olá, {user.fullname}. Suas categorias.</p>
        </div>
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onOpenTasks}>
            Tarefas
          </button>
          <button type="button" className="btn-secondary" onClick={onLogout}>
            Sair
          </button>
        </div>
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="panel-form" aria-labelledby="category-form-title">
        <h2 id="category-form-title">
          {editingId ? 'Editar categoria' : 'Nova categoria'}
        </h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="name">
            Nome
            <input
              id="name"
              name="name"
              type="text"
              required
              maxLength={255}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label htmlFor="description">
            Descrição
            <input
              id="description"
              name="description"
              type="text"
              maxLength={255}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Salvando…' : editingId ? 'Salvar' : 'Adicionar'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="task-list" aria-labelledby="category-list-title">
        <h2 id="category-list-title">Lista</h2>

        {loading ? (
          <p>Carregando…</p>
        ) : categories.length === 0 ? (
          <p>Nenhuma categoria ainda.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Descrição</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <strong>{category.name}</strong>
                  </td>
                  <td>{category.description || '—'}</td>
                  <td className="task-actions">
                    <div className="task-actions-inner">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => startEdit(category)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-link danger"
                        onClick={() => void handleDelete(category)}
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
