import { NO_INDEX } from '@/lib/seo/site'

import type { Metadata } from 'next'

export const metadata: Metadata = NO_INDEX

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children
}
