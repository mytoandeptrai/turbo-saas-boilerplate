import { redirect } from 'next/navigation'

import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { SellerOverviewPage } from '@/features/seller/seller-overview-page'

export default function Page() {
  if (!features.multiMerchant) redirect(appPaths.seller.settings.href)
  return <SellerOverviewPage />
}
