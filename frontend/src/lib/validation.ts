import type { Operation, OperationInput, OperationType } from '../types'
import { toIso } from './format'

/** Значения формы как их вводит человек: сумма — строка в рублях. */
export interface FormValues {
  type: OperationType
  amount: string
  category: string
  date: string
  description: string
}

export type FormErrors = Partial<Record<keyof FormValues, string>>

const MAX_KOPECKS = 1_000_000_000_000

/** «1 234,5» → 123450. Возвращает null, если это не сумма. */
export function parseAmount(text: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ''))
  if (!match) return null
  // Без умножения дробей: 1.15 * 100 в JavaScript — это 114.99999999999999.
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

export function emptyForm(today = new Date()): FormValues {
  return { type: 'expense', amount: '', category: '', date: toIso(today), description: '' }
}

export function toForm(operation: Operation): FormValues {
  const { type, amount, category, date, description } = operation
  const kopecks = amount % 100
  const rubles = String((amount - kopecks) / 100)
  return {
    type,
    category,
    date,
    description,
    amount: kopecks ? `${rubles},${String(kopecks).padStart(2, '0')}` : rubles,
  }
}

export function validate(
  values: FormValues,
): { ok: true; data: OperationInput } | { ok: false; errors: FormErrors } {
  const errors: FormErrors = {}
  const amount = parseAmount(values.amount)

  if (!values.amount.trim()) errors.amount = 'Укажите сумму'
  else if (amount === null) errors.amount = 'Введите число, например 1250,50'
  else if (amount === 0) errors.amount = 'Сумма должна быть больше нуля'
  else if (amount > MAX_KOPECKS) errors.amount = 'Слишком большая сумма'

  if (!values.category) errors.category = 'Выберите категорию'
  if (!values.date) errors.date = 'Укажите дату'
  else if (values.date < '2000-01-01' || values.date > '2100-01-01') {
    errors.date = 'Дата должна быть между 2000 и 2100 годом'
  }
  if (values.description.trim().length > 200) errors.description = 'Не длиннее 200 символов'

  if (amount === null || Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    data: { ...values, amount, description: values.description.trim() },
  }
}
