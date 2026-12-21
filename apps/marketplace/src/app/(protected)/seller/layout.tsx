import { features } from '@/config/features'
import { SellerShell } from '@/features/seller/seller-shell'
import { SignetShell } from '@/features/seller/signet-shell'

export default function SellerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const Shell = features.multiMerchant ? SellerShell : SignetShell
  return <Shell>{children}</Shell>
}
