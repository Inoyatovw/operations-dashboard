import { useEffect, useState } from 'react'
import {
  PAGE_SIZE,
  useCategories,
  useDeleteOperation,
  useOperations,
  useSaveOperation,
  useSummary,
} from './api/operations'
import { CashflowChart } from './components/CashflowChart'
import { FilterBar } from './components/FilterBar'
import { Modal } from './components/Modal'
import { OperationForm } from './components/OperationForm'
import { OperationsTable } from './components/OperationsTable'
import { SummaryTiles } from './components/SummaryTiles'
import { useFilters } from './hooks/useFilters'
import { isRangeValid } from './lib/filters'
import { formatDate, formatSigned } from './lib/format'
import { emptyForm, toForm } from './lib/validation'
import type { Operation } from './types'

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; operation: Operation }
  | { kind: 'delete'; operation: Operation }

export function App() {
  const { filters, update, reset } = useFilters()
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const rangeValid = isRangeValid(filters)
  const categories = useCategories()
  const operations = useOperations(filters, rangeValid)
  const summary = useSummary(filters, rangeValid)
  const save = useSaveOperation()
  const remove = useDeleteOperation()

  // Удалили последнюю строку страницы — переходим на последнюю существующую.
  const total = operations.isPlaceholderData ? undefined : operations.data?.total
  useEffect(() => {
    if (total === undefined) return
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
    if (filters.page > pages) update({ page: pages })
  }, [total, filters.page, update])

  function open(next: Dialog) {
    save.reset()
    remove.reset()
    setDialog(next)
  }
  const close = () => setDialog(null)

  const queries = [categories, operations, summary]
  const failed = queries.find((query) => query.isError)
  const updating = operations.isPlaceholderData || summary.isPlaceholderData

  return (
    <main>
      <header className="page-header">
        <h1>История операций</h1>
        <button
          type="button"
          className="button-primary"
          disabled={!categories.data}
          onClick={() => open({ kind: 'create' })}
        >
          Добавить операцию
        </button>
      </header>

      <FilterBar
        filters={filters}
        categories={categories.data}
        onChange={update}
        onReset={reset}
      />

      {failed && (
        <div className="card banner" role="alert">
          <span>Не удалось загрузить данные. {failed.error?.message}</span>
          <button
            type="button"
            onClick={() => queries.forEach((query) => query.isError && void query.refetch())}
          >
            Повторить
          </button>
        </div>
      )}

      <div className="content" aria-busy={updating} data-updating={updating || undefined}>
        {summary.data ? (
          <>
            <SummaryTiles summary={summary.data} type={filters.type} />
            <CashflowChart summary={summary.data} type={filters.type} />
          </>
        ) : (
          summary.isPending && rangeValid && <div className="card skeleton">Загружаем сводку…</div>
        )}

        {operations.data ? (
          <OperationsTable
            data={operations.data}
            filters={filters}
            onChange={update}
            onEdit={(operation) => open({ kind: 'edit', operation })}
            onDelete={(operation) => open({ kind: 'delete', operation })}
          />
        ) : (
          operations.isPending &&
          rangeValid && <div className="card skeleton">Загружаем операции…</div>
        )}
      </div>

      {dialog && dialog.kind !== 'delete' && categories.data && (
        <Modal
          title={dialog.kind === 'create' ? 'Новая операция' : 'Изменить операцию'}
          onClose={close}
        >
          <OperationForm
            initial={dialog.kind === 'edit' ? toForm(dialog.operation) : emptyForm()}
            categories={categories.data}
            submitLabel={dialog.kind === 'create' ? 'Добавить' : 'Сохранить'}
            pending={save.isPending}
            serverError={save.error?.message}
            onCancel={close}
            onSubmit={(data) =>
              save.mutate(
                { id: dialog.kind === 'edit' ? dialog.operation.id : undefined, data },
                { onSuccess: close },
              )
            }
          />
        </Modal>
      )}

      {dialog?.kind === 'delete' && (
        <Modal title="Удалить операцию?" onClose={close}>
          <p>
            {dialog.operation.description || dialog.operation.category},{' '}
            {formatSigned(dialog.operation.amount, dialog.operation.type)},{' '}
            {formatDate(dialog.operation.date)}. Отменить удаление будет нельзя.
          </p>
          {remove.error && (
            <p className="error" role="alert">
              Не удалось удалить: {remove.error.message}
            </p>
          )}
          <div className="form-actions">
            <button type="button" onClick={close}>
              Отмена
            </button>
            <button
              type="button"
              className="button-danger"
              disabled={remove.isPending}
              onClick={() => remove.mutate(dialog.operation.id, { onSuccess: close })}
            >
              {remove.isPending ? 'Удаляем…' : 'Удалить'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
