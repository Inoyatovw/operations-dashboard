import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, fromSearch, isRangeValid, periodRange, toSearch } from './filters'
import { formatMoney, formatSigned, plural } from './format'
import { emptyForm, parseAmount, toForm, validate } from './validation'

/** Intl ставит неразрывные пробелы; для сравнения меняем их на обычные. */
const plain = (text: string) => text.replace(/\s/g, ' ')

describe('суммы', () => {
  it.each([
    ['1250', 125_000],
    ['1 250,5', 125_050],
    ['1.15', 115],
    ['0,01', 1],
    ['', null],
    ['-5', null],
    ['1,234', null],
    ['1e3', null],
  ])('parseAmount(%j) → %j', (text, expected) => {
    expect(parseAmount(text)).toBe(expected)
  })

  it('форматирует рубли и копейки', () => {
    expect(plain(formatMoney(123_456_700))).toBe('1 234 567 ₽')
    expect(plain(formatMoney(1050))).toBe('10,50 ₽')
    expect(plain(formatMoney(-1005))).toBe('−10,05 ₽')
    expect(plain(formatSigned(500, 'income'))).toBe('+5 ₽')
  })

  it('форма и операция переводятся друг в друга без потерь', () => {
    const data = {
      type: 'income' as const,
      amount: 100_005,
      category: 'Зарплата',
      date: '2025-03-05',
      description: 'Аванс',
    }
    expect(validate(toForm({ id: 1, ...data }))).toEqual({ ok: true, data })
  })
})

describe('проверка формы', () => {
  it('сообщает обо всех незаполненных полях', () => {
    const result = validate({ ...emptyForm(), date: '' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(['amount', 'category', 'date'])
  })
})

describe('фильтры', () => {
  const today = new Date(2025, 2, 15)

  it('считает границы периода', () => {
    const range = (period: '30d' | '12m' | 'all') =>
      periodRange({ ...DEFAULT_FILTERS, period }, today)
    expect(range('30d')).toEqual({ from: '2025-02-14', to: '2025-03-15' })
    expect(range('12m')).toEqual({ from: '2024-04-01', to: '2025-03-15' })
    expect(range('all')).toEqual({})
  })

  it('сохраняются в адресе и восстанавливаются', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      period: 'custom' as const,
      dateFrom: '2025-01-01',
      category: 'Кафе',
      q: 'обед & ужин',
      page: 3,
    }
    expect(fromSearch(toSearch(filters))).toEqual(filters)
    expect(toSearch(DEFAULT_FILTERS)).toBe('')
  })

  it('отбрасывают мусор из адреса', () => {
    expect(fromSearch('?period=x&type=y&sort=z&page=-1&dateFrom=abc')).toEqual(DEFAULT_FILTERS)
  })

  it('замечают перепутанные даты', () => {
    const filters = { ...DEFAULT_FILTERS, period: 'custom' as const }
    expect(isRangeValid({ ...filters, dateFrom: '2025-02-01', dateTo: '2025-01-01' })).toBe(false)
    expect(isRangeValid({ ...filters, dateFrom: '2025-02-01' })).toBe(true)
  })
})

it('склоняет существительные', () => {
  const word = (n: number) => plural(n, 'операция', 'операции', 'операций')
  expect([1, 3, 5, 11, 21].map(word)).toEqual([
    'операция',
    'операции',
    'операций',
    'операций',
    'операция',
  ])
})
