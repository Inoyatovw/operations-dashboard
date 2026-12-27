import { hasActiveFilters, isRangeValid, PERIODS } from '../lib/filters'
import type { Categories, Filters, OperationType, Period } from '../types'
import { SearchInput } from './SearchInput'

interface Props {
  filters: Filters
  categories?: Categories
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
}

export function FilterBar({ filters, categories, onChange, onReset }: Props) {
  const rangeValid = isRangeValid(filters)

  function changeCategory(category: string) {
    // Категория однозначно определяет тип, поэтому выставляем и его.
    const type = (['income', 'expense'] as const).find((item) =>
      categories?.[item].includes(category),
    )
    onChange(type ? { category, type } : { category })
  }

  return (
    <section className="filters" aria-label="Фильтры">
      <label className="field">
        <span>Период</span>
        <select
          value={filters.period}
          onChange={(event) => onChange({ period: event.target.value as Period })}
        >
          {PERIODS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {filters.period === 'custom' && (
        <>
          <label className="field">
            <span>С</span>
            <input
              type="date"
              value={filters.dateFrom}
              aria-invalid={!rangeValid}
              onChange={(event) => onChange({ dateFrom: event.target.value })}
            />
          </label>
          <label className="field">
            <span>По</span>
            <input
              type="date"
              value={filters.dateTo}
              aria-invalid={!rangeValid}
              onChange={(event) => onChange({ dateTo: event.target.value })}
            />
          </label>
        </>
      )}

      <label className="field">
        <span>Тип</span>
        <select
          value={filters.type}
          onChange={(event) =>
            onChange({ type: event.target.value as OperationType | '', category: '' })
          }
        >
          <option value="">Все операции</option>
          <option value="income">Доходы</option>
          <option value="expense">Расходы</option>
        </select>
      </label>

      <label className="field">
        <span>Категория</span>
        <select value={filters.category} onChange={(event) => changeCategory(event.target.value)}>
          <option value="">Все категории</option>
          {categories &&
            (['expense', 'income'] as const)
              .filter((type) => !filters.type || filters.type === type)
              .map((type) => (
                <optgroup key={type} label={type === 'income' ? 'Доходы' : 'Расходы'}>
                  {categories[type].map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </optgroup>
              ))}
        </select>
      </label>

      <label className="field field-search">
        <span>Поиск по описанию</span>
        <SearchInput value={filters.q} onChange={(q) => onChange({ q })} />
      </label>

      {hasActiveFilters(filters) && (
        <button type="button" className="button-quiet" onClick={onReset}>
          Сбросить
        </button>
      )}

      {!rangeValid && (
        <p className="error filters-error" role="alert">
          Начало периода позже конца. Исправьте даты, чтобы обновить данные.
        </p>
      )}
    </section>
  )
}
