import { apiFetch, parseError } from './client'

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

async function publicPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json() as Promise<T>
}

export async function registerUser(payload: {
  username: string
  fullname: string
  email: string
  password: string
}): Promise<AuthResponse> {
  return publicPost('/auth/register/', payload)
}

export async function loginUser(payload: {
  username: string
  password: string
}): Promise<AuthResponse> {
  return publicPost('/auth/login/', payload)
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

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = localStorage.getItem('refresh')
  if (!refresh) return null

  try {
    const data = await apiFetch<{ access: string }>('/auth/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    })
    localStorage.setItem('access', data.access)
    return data.access
  } catch {
    clearSession()
    return null
  }
}
