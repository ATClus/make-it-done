const API_BASE = '/api'

export type AuthUser = {
  id: string
  username: string
  fullname: string
  email: string
  created_at: string
}

export type AuthResponse = {
  user: AuthUser
  access: string
  refresh: string
}

type ApiErrorBody = {
  detail?: string
  [key: string]: unknown
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ApiErrorBody
    if (typeof data.detail === 'string') return data.detail

    const firstField = Object.entries(data).find(
      ([, value]) => Array.isArray(value) && value.length > 0,
    )
    if (firstField) {
      const [field, messages] = firstField
      return `${field}: ${(messages as string[]).join(' ')}`
    }
  } catch {
    // ignore JSON parse errors
  }
  return 'Não foi possível concluir a solicitação.'
}

export async function registerUser(payload: {
  username: string
  fullname: string
  email: string
  password: string
}): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/auth/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json()
}

export async function loginUser(payload: {
  username: string
  password: string
}): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json()
}

export function saveSession(auth: AuthResponse) {
  localStorage.setItem('access', auth.access)
  localStorage.setItem('refresh', auth.refresh)
  localStorage.setItem('user', JSON.stringify(auth.user))
}

export function clearSession() {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
  localStorage.removeItem('user')
}

export function loadUser(): AuthUser | null {
  const raw = localStorage.getItem('user')
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}
