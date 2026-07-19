import { apiFetch } from './client'

export type Category = {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export type CategoryPayload = {
  name: string
  description?: string
}

type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export async function listCategories(): Promise<Category[]> {
  const data = await apiFetch<Paginated<Category>>('/categories/')
  return data.results
}

export async function createCategory(
  payload: CategoryPayload,
): Promise<Category> {
  return apiFetch<Category>('/categories/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateCategory(
  id: string,
  payload: Partial<CategoryPayload>,
): Promise<Category> {
  return apiFetch<Category>(`/categories/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteCategory(id: string): Promise<void> {
  await apiFetch<void>(`/categories/${id}/`, { method: 'DELETE' })
}
