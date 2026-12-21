import { requireFeature } from '@/config/features'
import { AdminShell } from '@/features/admin/admin-shell'

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  requireFeature('accounting')
  return <AdminShell>{children}</AdminShell>
}
