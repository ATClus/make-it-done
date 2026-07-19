import { useEffect, useState } from 'react'
import { fetchInspireQuote, type InspireQuote } from '../api/inspire'

export function InspireWidget() {
  const [quote, setQuote] = useState<InspireQuote | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setQuote(await fetchInspireQuote())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar citação.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  return (
    <section className="inspire-widget" aria-labelledby="inspire-title">
      <div className="topbar">
        <h2 id="inspire-title">Inspiração</h2>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => void load()}
          disabled={loading}
        >
          {loading ? 'Carregando…' : 'Nova citação'}
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!error && quote && (
        <blockquote>
          <p>“{quote.content}”</p>
          <footer>— {quote.author}</footer>
        </blockquote>
      )}
    </section>
  )
}
