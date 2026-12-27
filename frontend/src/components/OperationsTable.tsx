import { PAGE_SIZE } from '../api/operations'
import { formatDate, formatSigned, plural } from '../lib/format'
import type { Filters, Operation, OperationPage, SortField } from '../types'

interface Props {
  data: OperationPage
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  onEdit: (operation: Operation) => void
  onDelete: (operation: Operation) => void
}

export function OperationsTable({ data, filters, onChange, onEdit, onDelete }: Props) {
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE))

  function sortBy(sort: SortField) {
    const reverse = filters.sort === sort && filters.order === 'desc'
    onChange({ sort, order: reverse ? 'asc' : 'desc' })
  }

  function sortHeader(field: SortField, label: string, className?: string) {
    const active = filters.sort === field
    return (
      <th
        className={className}
        aria-sort={active ? (filters.order === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        <button type="button" className="sort" onClick={() => sortBy(field)}>
          {label}
          <span aria-hidden="true">{active ? (filters.order === 'asc' ? '↑' : '↓') : '↕'}</span>
        </button>
      </th>
    )
  }

  return (
    <section className="card">
      <header className="card-header">
        <h2>Операции</h2>
        <span className="muted">
          {data.total.toLocaleString('ru-RU')}{' '}
          {plural(data.total, 'операция', 'операции', 'операций')}
        </span>
      </header>

      {data.total === 0 ? (
        <p className="empty">Ничего не найдено. Измените фильтры или добавьте операцию.</p>
      ) : (
        <>
          <table className="operations">
            <thead>
              <tr>
                {sortHeader('date', 'Дата')}
                <th>Описание</th>
                <th>Категория</th>
                {sortHeader('amount', 'Сумма', 'num')}
                <th>
                  <span className="visually-hidden">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((operation) => {
                const name = operation.description || operation.category
                return (
                  <tr key={operation.id}>
                    <td className="cell-date">{formatDate(operation.date)}</td>
                    <td className="cell-description">{operation.description || '—'}</td>
                    <td className="cell-category">{operation.category}</td>
                    <td className={`cell-amount num ${operation.type}`}>
                      {formatSigned(operation.amount, operation.type)}
                    </td>
                    <td className="cell-actions">
                      <button
                        type="button"
                        className="button-quiet"
                        aria-label={`Изменить: ${name}`}
                        onClick={() => onEdit(operation)}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="button-quiet"
                        aria-label={`Удалить: ${name}`}
                        onClick={() => onDelete(operation)}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <nav className="pagination" aria-label="Страницы">
            <button
              type="button"
              disabled={filters.page <= 1}
              onClick={() => onChange({ page: filters.page - 1 })}
            >
              Назад
            </button>
            <span className="muted">
              Страница {filters.page} из {pages}
            </span>
            <button
              type="button"
              disabled={filters.page >= pages}
              onClick={() => onChange({ page: filters.page + 1 })}
            >
              Вперёд
            </button>
          </nav>
        </>
      )}
    </section>
  )
}
