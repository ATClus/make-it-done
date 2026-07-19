import { useState } from 'react'
import { clearSession, loadUser, type AuthUser } from './api/auth'
import { AuthPage } from './components/AuthPage'
import { CategoriesPage } from './components/CategoriesPage'
import { TasksPage } from './components/TasksPage'

type Screen = 'tasks' | 'categories'

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadUser())
  const [screen, setScreen] = useState<Screen>('tasks')

  function handleLogout() {
    clearSession()
    setUser(null)
    setScreen('tasks')
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />
  }

  if (screen === 'categories') {
    return (
      <CategoriesPage
        user={user}
        onLogout={handleLogout}
        onOpenTasks={() => setScreen('tasks')}
      />
    )
  }

  return (
    <TasksPage
      user={user}
      onLogout={handleLogout}
      onOpenCategories={() => setScreen('categories')}
    />
  )
}
