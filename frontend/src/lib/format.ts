import type { GroupBy, OperationType } from '../types'

const CURRENCY = 'RUB'

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const compact = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })

export function formatMoney(kopecks: number): string {
  // Копейки показываем обе или ни одной: «10,50 ₽», а не «10,5 ₽».
  const text = money.format(Math.abs(kopecks) / 100).replace(/,(\d)(?!\d)/, ',$10')
  return kopecks < 0 ? `−${text}` : text
}

export function formatSigned(kopecks: number, type: OperationType): string {
  return `${type === 'income' ? '+' : '−'}${formatMoney(kopecks)}`
}

export function formatAxis(kopecks: number): string {
  return compact.format(kopecks / 100)
}

/** ГГГГ-ММ-ДД как местная дата: new Date('2025-01-01') дала бы полночь по UTC. */
export function parseDate(iso: string): Date {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toIso(date: Date): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('ru-RU', options)
  return (iso: string) => formatter.format(parseDate(iso)).replace(' г.', '')
}

export const formatDate = format({ day: 'numeric', month: 'short', year: 'numeric' })
const dayMonth = format({ day: 'numeric', month: 'short' })
const monthShort = format({ month: 'short' })
const monthFull = format({ month: 'long', year: 'numeric' })
const yearOnly = format({ year: 'numeric' })

export function tickLabel(start: string, group: GroupBy): string {
  if (group === 'year') return yearOnly(start)
  if (group === 'month') return monthShort(start)
  return dayMonth(start)
}

export function bucketLabel(start: string, group: GroupBy): string {
  if (group === 'year') return yearOnly(start)
  if (group === 'month') return monthFull(start)
  if (group === 'week') return `Неделя с ${dayMonth(start)}`
  return formatDate(start)
}

export function plural(count: number, one: string, few: string, many: string): string {
  const rule = new Intl.PluralRules('ru-RU').select(count)
  return rule === 'one' ? one : rule === 'few' ? few : many
}
