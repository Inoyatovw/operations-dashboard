import { formatMoney } from '../lib/format'
import type { OperationType, Summary } from '../types'

interface Props {
  summary: Summary
  /** При фильтре по типу вторая сумма и разница теряют смысл. */
  type: OperationType | ''
}

export function SummaryTiles({ summary, type }: Props) {
  const tiles = [
    { label: 'Доходы', value: type === 'expense' ? null : summary.income },
    { label: 'Расходы', value: type === 'income' ? null : summary.expense },
    { label: 'Разница', value: type ? null : summary.income - summary.expense },
  ]
  return (
    <dl className="tiles">
      {tiles.map(({ label, value }) => (
        <div key={label} className="card tile">
          <dt>{label}</dt>
          <dd>{value === null ? '—' : formatMoney(value)}</dd>
        </div>
      ))}
    </dl>
  )
}
