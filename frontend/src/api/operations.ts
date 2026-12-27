import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { periodRange } from '../lib/filters'
import type {
  Categories,
  Filters,
  Operation,
  OperationInput,
  OperationPage,
  Summary,
} from '../types'
import { request } from './client'

export const PAGE_SIZE = 10

function filterParams(filters: Filters) {
  const { from, to } = periodRange(filters)
  return {
    date_from: from,
    date_to: to,
    type: filters.type,
    category: filters.category,
    q: filters.q.trim(),
  }
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => request<Categories>('/categories', { signal }),
    staleTime: Infinity,
  })
}

export function useOperations(filters: Filters, enabled: boolean) {
  const query = {
    ...filterParams(filters),
    sort: filters.sort,
    order: filters.order,
    page: filters.page,
    page_size: PAGE_SIZE,
  }
  return useQuery({
    queryKey: ['operations', query],
    queryFn: ({ signal }) => request<OperationPage>('/operations', { query, signal }),
    // Прежние строки остаются на экране, пока грузятся новые.
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSummary(filters: Filters, enabled: boolean) {
  const query = filterParams(filters)
  return useQuery({
    queryKey: ['summary', query],
    queryFn: ({ signal }) => request<Summary>('/summary', { query, signal }),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** После любого изменения устаревают и список, и сводка с графиком. */
function useRefresh() {
  const client = useQueryClient()
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['operations'] }),
      client.invalidateQueries({ queryKey: ['summary'] }),
    ])
}

export function useSaveOperation() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: OperationInput }) =>
      id === undefined
        ? request<Operation>('/operations', { method: 'POST', body: data })
        : request<Operation>(`/operations/${id}`, { method: 'PUT', body: data }),
    onSuccess: () => void refresh(),
  })
}

export function useDeleteOperation() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: number) => request<void>(`/operations/${id}`, { method: 'DELETE' }),
    onSuccess: () => void refresh(),
  })
}
