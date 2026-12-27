import { useId, useRef, useState, type FormEvent } from 'react'
import { validate, type FormErrors, type FormValues } from '../lib/validation'
import type { Categories, OperationInput, OperationType } from '../types'

interface Props {
  initial: FormValues
  categories: Categories
  submitLabel: string
  pending: boolean
  serverError?: string
  onSubmit: (data: OperationInput) => void
  onCancel: () => void
}

export function OperationForm(props: Props) {
  const { initial, categories, submitLabel, pending, serverError, onSubmit, onCancel } = props
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<FormErrors>({})
  const form = useRef<HTMLFormElement>(null)
  const id = useId()

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function changeType(type: OperationType) {
    set('type', type)
    set('category', '')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    const result = validate(values)
    if (result.ok) {
      onSubmit(result.data)
      return
    }
    setErrors(result.errors)
    const first = (['amount', 'category', 'date', 'description'] as const).find(
      (key) => result.errors[key],
    )
    form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  /** Связывает поле с текстом ошибки для программ чтения с экрана. */
  const control = (name: keyof FormValues) => ({
    name,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${id}-${name}` : undefined,
  })
  const error = (name: keyof FormValues) =>
    errors[name] && (
      <span className="error" id={`${id}-${name}`}>
        {errors[name]}
      </span>
    )

  return (
    <form ref={form} className="form" noValidate onSubmit={handleSubmit}>
      <fieldset className="segmented">
        <legend className="visually-hidden">Тип операции</legend>
        {(['expense', 'income'] as const).map((type) => (
          <label key={type}>
            <input
              type="radio"
              name="type"
              checked={values.type === type}
              onChange={() => changeType(type)}
            />
            <span>{type === 'income' ? 'Доход' : 'Расход'}</span>
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor={`${id}-a`}>Сумма, ₽</label>
        <input
          id={`${id}-a`}
          {...control('amount')}
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          placeholder="0,00"
          value={values.amount}
          onChange={(event) => set('amount', event.target.value)}
        />
        {error('amount')}
      </div>

      <div className="field">
        <label htmlFor={`${id}-c`}>Категория</label>
        <select
          id={`${id}-c`}
          {...control('category')}
          value={values.category}
          onChange={(event) => set('category', event.target.value)}
        >
          <option value="">Выберите категорию</option>
          {categories[values.type].map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        {error('category')}
      </div>

      <div className="field">
        <label htmlFor={`${id}-d`}>Дата</label>
        <input
          id={`${id}-d`}
          {...control('date')}
          type="date"
          value={values.date}
          onChange={(event) => set('date', event.target.value)}
        />
        {error('date')}
      </div>

      <div className="field">
        <label htmlFor={`${id}-t`}>Описание (необязательно)</label>
        <input
          id={`${id}-t`}
          {...control('description')}
          autoComplete="off"
          maxLength={200}
          value={values.description}
          onChange={(event) => set('description', event.target.value)}
        />
        {error('description')}
      </div>

      {serverError && (
        <p className="error" role="alert">
          Не удалось сохранить: {serverError}
        </p>
      )}

      <div className="form-actions">
        <button type="button" onClick={onCancel}>
          Отмена
        </button>
        <button type="submit" className="button-primary" disabled={pending}>
          {pending ? 'Сохраняем…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
