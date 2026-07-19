import { apiFetch } from './client'

export type TaskShare = {
  id: string
  user_email: string
  user_username: string
  permission: 'view' | 'edit'
  created_at: string
  updated_at: string
}

export type TaskSharePayload = {
  email: string
  permission: 'view' | 'edit'
}

type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export async function listShares(taskId: string): Promise<TaskShare[]> {
  const data = await apiFetch<Paginated<TaskShare>>(
    `/tasks/${taskId}/shares/`,
  )
  return data.results
}

export async function createShare(
  taskId: string,
  payload: TaskSharePayload,
): Promise<TaskShare> {
  return apiFetch<TaskShare>(`/tasks/${taskId}/shares/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateShare(
  taskId: string,
  shareId: string,
  payload: Partial<TaskSharePayload>,
): Promise<TaskShare> {
  return apiFetch<TaskShare>(`/tasks/${taskId}/shares/${shareId}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteShare(
  taskId: string,
  shareId: string,
): Promise<void> {
  await apiFetch<void>(`/tasks/${taskId}/shares/${shareId}/`, {
    method: 'DELETE',
  })
}
