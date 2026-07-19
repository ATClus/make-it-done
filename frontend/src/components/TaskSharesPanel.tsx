import { useEffect, useState, type FormEvent } from 'react'
import {
  createShare,
  deleteShare,
  listShares,
  type TaskShare,
} from '../api/shares'
import type { Task } from '../api/tasks'

export function TaskSharesPanel({
  task,
  onClose,
  onChanged,
}: {
  task: Task
  onClose: () => void
  onChanged: (isShared: boolean) => void
}) {
  const [shares, setShares] = useState<TaskShare[]>([])
  const [email, setEmail] = useState('')
  const [permission, setPermission] = useState<'view' | 'edit'>('view')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await listShares(task.id)
        if (active) setShares(data)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar os compartilhamentos.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [task.id])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const created = await createShare(task.id, {
        email: email.trim(),
        permission,
      })
      setShares((current) => [created, ...current])
      setEmail('')
      setPermission('view')
      onChanged(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao compartilhar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(share: TaskShare) {
    const confirmed = window.confirm(
      `Remover acesso de ${share.user_email}?`,
    )
    if (!confirmed) return

    setError('')
    try {
      await deleteShare(task.id, share.id)
      const next = shares.filter((item) => item.id !== share.id)
      setShares(next)
      onChanged(next.length > 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover.')
    }
  }

  return (
    <section className="panel-form" aria-labelledby="share-form-title">
      <div className="topbar">
        <h2 id="share-form-title">Compartilhar: {task.title}</h2>
        <button type="button" className="btn-secondary" onClick={onClose}>
          Fechar
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <label htmlFor="share-email">
            E-mail
            <input
              id="share-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label htmlFor="share-permission">
            Permissão
            <select
              id="share-permission"
              name="permission"
              value={permission}
              onChange={(e) =>
                setPermission(e.target.value as 'view' | 'edit')
              }
            >
              <option value="view">Visualizar</option>
              <option value="edit">Editar</option>
            </select>
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Enviando…' : 'Compartilhar'}
          </button>
        </div>
      </form>

      {loading ? (
        <p>Carregando…</p>
      ) : shares.length === 0 ? (
        <p>Nenhum compartilhamento.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">E-mail</th>
              <th scope="col">Permissão</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {shares.map((share) => (
              <tr key={share.id}>
                <td>{share.user_email}</td>
                <td>{share.permission === 'edit' ? 'Editar' : 'Visualizar'}</td>
                <td className="task-actions">
                  <div className="task-actions-inner">
                    <button
                      type="button"
                      className="btn-link danger"
                      onClick={() => void handleDelete(share)}
                    >
                      Remover
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
