import { notFound } from 'next/navigation'

import { features } from '@/config/features'
import { SellerSettingsPage } from '@/features/seller/seller-settings-page'

export default function Page() {
  // With many businesses per seller, each one is managed on its own page instead
  if (features.multiMerchant) notFound()
  return <SellerSettingsPage />
}
