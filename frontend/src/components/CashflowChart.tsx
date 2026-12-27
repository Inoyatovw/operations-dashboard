import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { bucketLabel, formatAxis, formatMoney, tickLabel } from '../lib/format'
import type { GroupBy, OperationType, SeriesPoint, Summary } from '../types'

// Цвет закреплён за типом операции и не меняется при фильтрации.
const SERIES: { key: OperationType; label: string; color: string }[] = [
  { key: 'income', label: 'Доходы', color: 'var(--series-income)' },
  { key: 'expense', label: 'Расходы', color: 'var(--series-expense)' },
]

const GROUP_TITLE: Record<GroupBy, string> = {
  day: 'по дням',
  week: 'по неделям',
  month: 'по месяцам',
  year: 'по годам',
}

interface Props {
  summary: Summary
  type: OperationType | ''
}

export function CashflowChart({ summary, type }: Props) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const { group_by: group, series } = summary
  const visible = SERIES.filter(({ key }) => !type || key === type)
  const title = visible.map(({ label }) => label).join(' и ').replace(' и Р', ' и р')

  return (
    <section className="card">
      <header className="card-header">
        <h2>
          {title} {GROUP_TITLE[group]}
        </h2>
        <button
          type="button"
          className="button-quiet"
          onClick={() => setView(view === 'chart' ? 'table' : 'chart')}
        >
          {view === 'chart' ? 'Таблица' : 'График'}
        </button>
      </header>

      {series.length === 0 ? (
        <p className="empty">За выбранный период нет данных для графика.</p>
      ) : view === 'table' ? (
        <SeriesTable series={series} group={group} visible={visible} />
      ) : (
        <>
          {visible.length > 1 && (
            <ul className="legend">
              {visible.map(({ key, label, color }) => (
                <li key={key}>
                  <i style={{ background: color }} />
                  {label}
                </li>
              ))}
            </ul>
          )}
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} barGap={2} barCategoryGap="24%" margin={{ top: 8, right: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis
                  dataKey="start"
                  tickFormatter={(start: string) => tickLabel(start, group)}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--axis)' }}
                  minTickGap={12}
                />
                <YAxis
                  tickFormatter={formatAxis}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Tooltip
                  cursor={{ fill: 'var(--hover)', stroke: 'none' }}
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    const point = payload?.[0]?.payload as SeriesPoint | undefined
                    if (!active || !point) return null
                    return (
                      <div className="tooltip">
                        <strong>{bucketLabel(point.start, group)}</strong>
                        {visible.map(({ key, label, color }) => (
                          <div key={key}>
                            <i style={{ background: color }} />
                            <span>{label}</span>
                            <b>{formatMoney(point[key])}</b>
                          </div>
                        ))}
                      </div>
                    )
                  }}
                />
                {visible.map(({ key, label, color }) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    name={label}
                    fill={color}
                    maxBarSize={24}
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  )
}

interface TableProps {
  series: SeriesPoint[]
  group: GroupBy
  visible: typeof SERIES
}

function SeriesTable({ series, group, visible }: TableProps) {
  return (
    <div className="series-table" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th>Период</th>
            {visible.map(({ key, label }) => (
              <th key={key} className="num">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {series.map((point) => (
            <tr key={point.start}>
              <td>{bucketLabel(point.start, group)}</td>
              {visible.map(({ key }) => (
                <td key={key} className="num">
                  {formatMoney(point[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
