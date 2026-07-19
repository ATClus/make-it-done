import { apiFetch } from './client'

export type TaskStatus = {
  id: string
  name: string
  description: string | null
}

export type Task = {
  id: string
  title: string
  description: string | null
  status: string
  status_name: string
  category: string | null
  category_name: string | null
  due_date: string | null
  is_shared: boolean
  created_at: string
  updated_at: string
}

export type TaskPayload = {
  title: string
  description?: string
  status: string
  category?: string | null
  due_date?: string | null
}

type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export async function listTaskStatuses(): Promise<TaskStatus[]> {
  const data = await apiFetch<Paginated<TaskStatus>>('/task-statuses/')
  return data.results
}

export async function listTasks(): Promise<Task[]> {
  const data = await apiFetch<Paginated<Task>>('/tasks/')
  return data.results
}

export async function createTask(payload: TaskPayload): Promise<Task> {
  return apiFetch<Task>('/tasks/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateTask(
  id: string,
  payload: Partial<TaskPayload>,
): Promise<Task> {
  return apiFetch<Task>(`/tasks/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteTask(id: string): Promise<void> {
  await apiFetch<void>(`/tasks/${id}/`, { method: 'DELETE' })
}
