import { requireFeature } from '@/config/features'
import { MerchantDetailPage } from '@/features/merchants/merchant-detail-page'

export default function Page() {
  requireFeature('multiMerchant')
  return <MerchantDetailPage />
}
