import { apiFetch } from './client'

export type InspireQuote = {
  content: string
  author: string
}

export async function fetchInspireQuote(): Promise<InspireQuote> {
  return apiFetch<InspireQuote>('/inspire/')
}
