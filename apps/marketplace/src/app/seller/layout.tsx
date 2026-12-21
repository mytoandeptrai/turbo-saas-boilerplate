import { SellerShell } from '@/features/seller/seller-shell'

export default function SellerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SellerShell>{children}</SellerShell>
}
