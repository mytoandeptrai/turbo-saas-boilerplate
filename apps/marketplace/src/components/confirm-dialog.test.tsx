import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { renderWithProviders } from '@/testing/render'

const action = (onConfirm = vi.fn()) => ({
  title: 'Mark as shipped?',
  description: 'Order ORD-1 moves to shipped.',
  confirmLabel: 'Mark shipped',
  onConfirm,
})

describe('confirm dialog', () => {
  it('stays closed without an action', () => {
    renderWithProviders(<ConfirmDialog action={null} onClose={vi.fn()} />)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('runs the action only after the confirm click', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    renderWithProviders(<ConfirmDialog action={action(onConfirm)} onClose={onClose} />)

    expect(screen.getByText('Order ORD-1 moves to shipped.')).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Mark shipped' }))
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(onClose)
  })

  it('closes without running the action on cancel', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    renderWithProviders(<ConfirmDialog action={action(onConfirm)} onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
