import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'

import { UserProvider } from '@/components/user-provider'

// oxlint-disable-next-line import/no-relative-parent-imports -- messages live beside src, as next-intl expects
import messages from '../../messages/en.json'

import type { StoredUser } from '@/lib/token'
import type { RenderOptions } from '@testing-library/react'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  })
}

interface ProviderOptions extends RenderOptions {
  /** Signed-in user exposed through UserProvider; anonymous by default */
  user?: StoredUser | null
}

export function renderWithProviders(
  ui: React.ReactElement,
  { user = null, ...options }: ProviderOptions = {},
) {
  const queryClient = createTestQueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <UserProvider user={user}>{ui}</UserProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
    options,
  )
}
