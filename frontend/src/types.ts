/** Типы повторяют схемы из backend/app/schemas.py. Все суммы — в копейках. */

export type OperationType = 'income' | 'expense'

export interface OperationInput {
  type: OperationType
  amount: number
  category: string
  /** ГГГГ-ММ-ДД */
  date: string
  description: string
}

export interface Operation extends OperationInput {
  id: number
}

export interface OperationPage {
  items: Operation[]
  total: number
  page: number
  page_size: number
}

export type GroupBy = 'day' | 'week' | 'month' | 'year'

export interface SeriesPoint {
  start: string
  income: number
  expense: number
}

export interface Summary {
  income: number
  expense: number
  count: number
  group_by: GroupBy
  series: SeriesPoint[]
}

export type Categories = Record<OperationType, string[]>

export type Period = '30d' | '90d' | '12m' | 'all' | 'custom'
export type SortField = 'date' | 'amount'
export type SortOrder = 'asc' | 'desc'

export interface Filters {
  period: Period
  /** Используются только при period === 'custom'. */
  dateFrom: string
  dateTo: string
  type: OperationType | ''
  category: string
  q: string
  sort: SortField
  order: SortOrder
  page: number
}
