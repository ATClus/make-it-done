import { useState, type FormEvent } from 'react'
import {
  clearSession,
  loadUser,
  loginUser,
  registerUser,
  saveSession,
} from './api/auth'
import type { AuthUser } from './api/auth'

type Mode = 'login' | 'register'

function AuthPage({
  onAuthenticated,
}: {
  onAuthenticated: (user: AuthUser) => void
}) {
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [fullname, setFullname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const auth =
        mode === 'login'
          ? await loginUser({ username, password })
          : await registerUser({ username, fullname, email, password })

      saveSession(auth)
      onAuthenticated(auth.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <header className="brand">
        <h1>Make It Done</h1>
        <p>Organize suas tarefas em um só lugar.</p>
      </header>

      <nav className="mode-nav" aria-label="Escolher acesso">
        <button
          type="button"
          className={mode === 'login' ? 'active' : undefined}
          onClick={() => {
            setMode('login')
            setError('')
          }}
        >
          Entrar
        </button>
        <button
          type="button"
          className={mode === 'register' ? 'active' : undefined}
          onClick={() => {
            setMode('register')
            setError('')
          }}
        >
          Criar conta
        </button>
      </nav>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h2>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>

        {mode === 'register' && (
          <>
            <label htmlFor="fullname">
              Nome completo
              <input
                id="fullname"
                name="fullname"
                type="text"
                autoComplete="name"
                required
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
              />
            </label>

            <label htmlFor="email">
              E-mail
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </>
        )}

        <label htmlFor="username">
          Usuário
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>

        <label htmlFor={mode === 'login' ? 'current-password' : 'new-password'}>
          Senha
          <input
            id={mode === 'login' ? 'current-password' : 'new-password'}
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            enterKeyHint="done"
          />
        </label>

        <label className="checkbox-row" htmlFor="show-password">
          <input
            id="show-password"
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          Mostrar senha
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading
            ? 'Aguarde…'
            : mode === 'login'
              ? 'Entrar'
              : 'Criar conta'}
        </button>
      </form>
    </main>
  )
}

function HomePage({
  user,
  onLogout,
}: {
  user: AuthUser
  onLogout: () => void
}) {
  return (
    <main className="page">
      <header className="brand">
        <h1>Make It Done</h1>
        <p>Olá, {user.fullname}.</p>
      </header>
      <p className="session-note">
        Você entrou como <strong>{user.username}</strong>.
      </p>
      <button type="button" onClick={onLogout}>
        Sair
      </button>
    </main>
  )
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadUser())

  function handleLogout() {
    clearSession()
    setUser(null)
  }

  if (user) {
    return <HomePage user={user} onLogout={handleLogout} />
  }

  return <AuthPage onAuthenticated={setUser} />
}
