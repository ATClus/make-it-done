const API_BASE = '/api'

type ApiErrorBody = {
  detail?: string
  [key: string]: unknown
}

export async function parseError(response: Response): Promise<string> {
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

export function getAccessToken(): string | null {
  return localStorage.getItem('access')
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getAccessToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
