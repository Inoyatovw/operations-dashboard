import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { emptyForm } from '../lib/validation'
import { OperationForm } from './OperationForm'

afterEach(cleanup)

function setup() {
  const onSubmit = vi.fn()
  render(
    <OperationForm
      initial={emptyForm(new Date(2025, 2, 15))}
      categories={{ income: ['Зарплата'], expense: ['Кафе'] }}
      submitLabel="Добавить"
      pending={false}
      onSubmit={onSubmit}
      onCancel={() => {}}
    />,
  )
  return { onSubmit, user: userEvent.setup() }
}

it('не отправляет пустую форму и показывает ошибки', async () => {
  const { onSubmit, user } = setup()
  await user.click(screen.getByRole('button', { name: 'Добавить' }))
  expect(onSubmit).not.toHaveBeenCalled()
  expect(screen.getByText('Укажите сумму')).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText('Сумма, ₽'))
})

it('отправляет сумму в копейках, а смена типа меняет список категорий', async () => {
  const { onSubmit, user } = setup()
  await user.click(screen.getByLabelText('Доход'))
  expect(screen.queryByRole('option', { name: 'Кафе' })).toBeNull()
  await user.type(screen.getByLabelText('Сумма, ₽'), '1 250,5')
  await user.selectOptions(screen.getByLabelText('Категория'), 'Зарплата')
  await user.click(screen.getByRole('button', { name: 'Добавить' }))
  expect(onSubmit).toHaveBeenCalledWith({
    type: 'income',
    amount: 125_050,
    category: 'Зарплата',
    date: '2025-03-15',
    description: '',
  })
})
