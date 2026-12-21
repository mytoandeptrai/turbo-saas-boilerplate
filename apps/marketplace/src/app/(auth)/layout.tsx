import type { ReactNode } from 'react'

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-1 items-center justify-center py-6 md:py-10">
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
