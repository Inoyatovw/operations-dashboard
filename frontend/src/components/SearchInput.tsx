import { useEffect, useRef, useState } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
}

/** Поле поиска с задержкой: запрос уходит, когда человек перестал печатать. */
export function SearchInput({ value, onChange }: Props) {
  const [text, setText] = useState(value)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    window.clearTimeout(timer.current)
    setText(value)
  }, [value])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function handleChange(next: string) {
    setText(next)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onChange(next), 300)
  }

  return (
    <input
      type="search"
      value={text}
      maxLength={200}
      placeholder="Например, такси"
      onChange={(event) => handleChange(event.target.value)}
    />
  )
}
