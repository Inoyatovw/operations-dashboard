import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_FILTERS, fromSearch, toSearch } from '../lib/filters'
import type { Filters } from '../types'

/** Фильтры живут в адресе страницы: их можно обновить, сохранить или отправить ссылкой. */
export function useFilters() {
  const [filters, setFilters] = useState(() => fromSearch(window.location.search))

  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname + toSearch(filters))
  }, [filters])

  // Любое изменение фильтра возвращает на первую страницу.
  const update = useCallback(
    (patch: Partial<Filters>) => setFilters((current) => ({ ...current, page: 1, ...patch })),
    [],
  )
  const reset = useCallback(
    () =>
      setFilters(({ sort, order }) => ({ ...DEFAULT_FILTERS, sort, order })),
    [],
  )

  return { filters, update, reset }
}
