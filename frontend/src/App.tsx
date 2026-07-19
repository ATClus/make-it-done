import { useState } from 'react'
import { clearSession, loadUser, type AuthUser } from './api/auth'
import { AuthPage } from './components/AuthPage'
import { TasksPage } from './components/TasksPage'

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadUser())

  function handleLogout() {
    clearSession()
    setUser(null)
  }

  if (user) {
    return <TasksPage user={user} onLogout={handleLogout} />
  }

  return <AuthPage onAuthenticated={setUser} />
}
