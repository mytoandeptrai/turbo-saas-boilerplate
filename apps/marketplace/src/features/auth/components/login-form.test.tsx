import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import { describe, expect, it } from 'vitest'

import { getToken, getUser } from '@/lib/token'
import { renderWithProviders } from '@/testing/render'

import { LoginForm } from './login-form'

describe('loginForm', () => {
  it('stores the session and returns to the storefront on success', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'user@example.com')
    await user.type(screen.getByLabelText('Password'), 'Pass123456')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => expect(useRouter().replace).toHaveBeenCalledWith('/'))
    expect(getToken()).toBe('mock-access-token')
    expect(getUser()?.email).toBe('user@example.com')
  })

  it('shows the API error when the credentials are rejected', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'user@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials.')
    expect(useRouter().replace).not.toHaveBeenCalled()
  })

  it('validates the fields before calling the API', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => expect(screen.getByLabelText('Email')).toBeInvalid())
    expect(useRouter().replace).not.toHaveBeenCalled()
  })
})
