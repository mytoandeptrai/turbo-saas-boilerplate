import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ErrorPage from '@/app/error'
import { renderWithProviders } from '@/testing/render'

describe('error page e2e', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(vi.fn())
  })
  it('calls reset on Try again click', async () => {
    const user = userEvent.setup()
    const reset = vi.fn()
    renderWithProviders(<ErrorPage error={new Error('Test error')} reset={reset} />)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reset).toHaveBeenCalledOnce()
  })

  it('displays error message', () => {
    renderWithProviders(<ErrorPage error={new Error('Something broke')} reset={vi.fn()} />)
    expect(screen.getByText('Something broke')).toBeInTheDocument()
  })
})
