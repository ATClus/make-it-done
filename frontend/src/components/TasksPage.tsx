import { useEffect, useState, type FormEvent } from 'react'
import type { AuthUser } from '../api/auth'
import { listCategories, type Category } from '../api/categories'
import {
  createTask,
  deleteTask,
  listTasks,
  listTaskStatuses,
  updateTask,
  type Task,
  type TaskStatus,
} from '../api/tasks'
import { TaskSharesPanel } from './TaskSharesPanel'
import { InspireWidget } from './InspireWidget'

type FormState = {
  title: string
  description: string
  status: string
  category: string
  due_date: string
}

const emptyForm: FormState = {
  title: '',
  description: '',
  status: '',
  category: '',
  due_date: '',
}

function statusLabel(
  statuses: TaskStatus[],
  statusId: string,
  fallback = '',
): string {
  const match = statuses.find((item) => item.id === statusId)
  return match?.description || match?.name || fallback
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Converte ISO (UTC) para o valor local do input datetime-local. */
function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Converte o valor local do datetime-local para ISO (UTC). */
function fromDatetimeLocalValue(local: string): string {
  return new Date(local).toISOString()
}

export function TasksPage({
  user,
  onLogout,
  onOpenCategories,
}: {
  user: AuthUser
  onLogout: () => void
  onOpenCategories: () => void
}) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [statuses, setStatuses] = useState<TaskStatus[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [sharingTask, setSharingTask] = useState<Task | null>(null)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSearch, setFilterSearch] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const pageSize = 10
  const filteredTasks = tasks.filter((task) => {
    if (filterStatus && task.status !== filterStatus) return false
    if (filterCategory && task.category !== filterCategory) return false
    if (filterSearch.trim()) {
      const q = filterSearch.trim().toLowerCase()
      const inTitle = task.title.toLowerCase().includes(q)
      const inDescription = (task.description || '').toLowerCase().includes(q)
      if (!inTitle && !inDescription) return false
    }
    return true
  })
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageTasks = filteredTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const [statusList, taskList, categoryList] = await Promise.all([
          listTaskStatuses(),
          listTasks(),
          listCategories(),
        ])
        if (!active) return

        setStatuses(statusList)
        setTasks(taskList)
        setCategories(categoryList)

        const pending = statusList.find((item) => item.name === 'pending')
        setForm((current) => ({
          ...current,
          status: current.status || pending?.id || statusList[0]?.id || '',
        }))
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

  function resetForm(nextStatus?: string) {
    const pending = statuses.find((item) => item.name === 'pending')
    setEditingId(null)
    setForm({
      ...emptyForm,
      status: nextStatus || pending?.id || statuses[0]?.id || '',
    })
  }

  function startEdit(task: Task) {
    setEditingId(task.id)
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      category: task.category || '',
      due_date: task.due_date ? toDatetimeLocalValue(task.due_date) : '',
    })
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      status: form.status,
      category: form.category || null,
      due_date: form.due_date ? fromDatetimeLocalValue(form.due_date) : null,
    }

    try {
      if (editingId) {
        const updated = await updateTask(editingId, payload)
        setTasks((current) =>
          current.map((task) => (task.id === updated.id ? updated : task)),
        )
      } else {
        const created = await createTask(payload)
        setTasks((current) => [created, ...current])
      }
      resetForm(form.status)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(task: Task) {
    const confirmed = window.confirm(`Excluir a tarefa "${task.title}"?`)
    if (!confirmed) return

    setError('')
    try {
      await deleteTask(task.id)
      setTasks((current) => current.filter((item) => item.id !== task.id))
      if (editingId === task.id) {
        resetForm()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  async function handleToggle(task: Task) {
    const pending = statuses.find((item) => item.name === 'pending')
    const done = statuses.find((item) => item.name === 'done')
    if (!pending || !done) return

    const next = task.status_name === 'done' ? pending : done
    const previous = task
    setTogglingId(task.id)
    setError('')
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id
          ? { ...item, status: next.id, status_name: next.name }
          : item,
      ),
    )

    try {
      const updated = await updateTask(task.id, { status: next.id })
      setTasks((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (err) {
      setTasks((current) =>
        current.map((item) => (item.id === previous.id ? previous : item)),
      )
      setError(err instanceof Error ? err.message : 'Erro ao alternar status.')
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <main className="page page-wide">
      <header className="topbar">
        <div className="brand">
          <h1>Make It Done</h1>
          <p>Olá, {user.fullname}. Suas tarefas.</p>
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onOpenCategories}
          >
            Categorias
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

      <InspireWidget />

      {sharingTask && (
        <TaskSharesPanel
          task={sharingTask}
          onClose={() => setSharingTask(null)}
          onChanged={(isShared) => {
            setTasks((current) =>
              current.map((item) =>
                item.id === sharingTask.id
                  ? { ...item, is_shared: isShared }
                  : item,
              ),
            )
            setSharingTask((current) =>
              current ? { ...current, is_shared: isShared } : current,
            )
          }}
        />
      )}

      <section className="panel-form" aria-labelledby="task-form-title">
        <h2 id="task-form-title">
          {editingId ? 'Editar tarefa' : 'Nova tarefa'}
        </h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="title">
            Título
            <input
              id="title"
              name="title"
              type="text"
              required
              maxLength={255}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <label htmlFor="description">
            Descrição
            <textarea
              id="description"
              name="description"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>

          <div className="form-row">
            <label htmlFor="status">
              Status
              <select
                id="status"
                name="status"
                required
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {statuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.description || item.name}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="category">
              Categoria
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="">Sem categoria</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label htmlFor="due_date">
            Prazo
            <input
              id="due_date"
              name="due_date"
              type="datetime-local"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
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
                onClick={() => resetForm()}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="task-list" aria-labelledby="task-list-title">
        <h2 id="task-list-title">Lista</h2>

        <div className="filters">
          <label htmlFor="filter-search">
            Busca
            <input
              id="filter-search"
              type="search"
              value={filterSearch}
              onChange={(e) => {
                setFilterSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Título ou descrição"
            />
          </label>
          <label htmlFor="filter-status">
            Status
            <select
              id="filter-status"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value)
                setPage(1)
              }}
            >
              <option value="">Todos</option>
              {statuses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.description || item.name}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="filter-category">
            Categoria
            <select
              id="filter-category"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value)
                setPage(1)
              }}
            >
              <option value="">Todas</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <p>Carregando…</p>
        ) : filteredTasks.length === 0 ? (
          <p>Nenhuma tarefa encontrada.</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th scope="col">Título</th>
                  <th scope="col">Status</th>
                  <th scope="col">Categoria</th>
                  <th scope="col">Prazo</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pageTasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <strong>{task.title}</strong>
                      {task.description &&
                        task.description.trim() !== task.title.trim() && (
                          <div className="task-desc">{task.description}</div>
                        )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`status status-${task.status_name} status-toggle`}
                        onClick={() => void handleToggle(task)}
                        disabled={togglingId === task.id}
                        title="Alternar pendente / concluída"
                      >
                        {statusLabel(statuses, task.status, task.status_name)}
                      </button>
                    </td>
                    <td>{task.category_name || '—'}</td>
                    <td>
                      {task.due_date
                        ? new Date(task.due_date).toLocaleString('pt-BR', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : '—'}
                    </td>
                    <td className="task-actions">
                      <div className="task-actions-inner">
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => startEdit(task)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => setSharingTask(task)}
                        >
                          Compartilhar
                        </button>
                        <button
                          type="button"
                          className="btn-link danger"
                          onClick={() => void handleDelete(task)}
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="form-actions pagination">
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <span>
                Página {currentPage} de {totalPages} ({filteredTasks.length}{' '}
                tarefas)
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Próxima
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
