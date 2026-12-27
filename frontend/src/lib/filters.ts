import type { Filters, Period } from '../types'
import { toIso } from './format'

export const DEFAULT_FILTERS: Filters = {
  period: '12m',
  dateFrom: '',
  dateTo: '',
  type: '',
  category: '',
  q: '',
  sort: 'date',
  order: 'desc',
  page: 1,
}

export const PERIODS: { value: Period; label: string }[] = [
  { value: '30d', label: '30 дней' },
  { value: '90d', label: '90 дней' },
  { value: '12m', label: '12 месяцев' },
  { value: 'all', label: 'За всё время' },
  { value: 'custom', label: 'Свой период' },
]

export function periodRange(
  filters: Pick<Filters, 'period' | 'dateFrom' | 'dateTo'>,
  today = new Date(),
): { from?: string; to?: string } {
  const back = (days: number) =>
    toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  switch (filters.period) {
    case '30d':
      return { from: back(29), to: toIso(today) }
    case '90d':
      return { from: back(89), to: toIso(today) }
    case '12m':
      // Текущий месяц и 11 предыдущих целиком, чтобы столбцы были сравнимы.
      return {
        from: toIso(new Date(today.getFullYear(), today.getMonth() - 11, 1)),
        to: toIso(today),
      }
    case 'custom':
      return { from: filters.dateFrom || undefined, to: filters.dateTo || undefined }
    case 'all':
      return {}
  }
}

export function isRangeValid(filters: Filters): boolean {
  const { from, to } = periodRange(filters)
  return !from || !to || from <= to
}

export function hasActiveFilters(filters: Filters): boolean {
  return (['period', 'type', 'category', 'q'] as const).some(
    (key) => filters[key] !== DEFAULT_FILTERS[key],
  )
}

/** В адрес попадает только то, что отличается от значений по умолчанию. */
export function toSearch(filters: Filters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== DEFAULT_FILTERS[key as keyof Filters]) params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/** Адрес мог быть изменён вручную, поэтому каждое значение проверяется. */
export function fromSearch(search: string): Filters {
  const params = new URLSearchParams(search)
  const oneOf = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const value = params.get(key)
    return allowed.find((item) => item === value) ?? fallback
  }
  const date = (key: string) => {
    const value = params.get(key) ?? ''
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : ''
  }
  const page = Number(params.get('page'))
  return {
    period: oneOf('period', PERIODS.map((item) => item.value), DEFAULT_FILTERS.period),
    dateFrom: date('dateFrom'),
    dateTo: date('dateTo'),
    type: oneOf('type', ['', 'income', 'expense'], ''),
    category: params.get('category') ?? '',
    q: (params.get('q') ?? '').slice(0, 200),
    sort: oneOf('sort', ['date', 'amount'], 'date'),
    order: oneOf('order', ['asc', 'desc'], 'desc'),
    page: Number.isInteger(page) && page >= 1 && page <= 1_000_000 ? page : 1,
  }
}
