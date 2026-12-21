import { requireFeature } from '@/config/features'
import { MerchantsPage } from '@/features/merchants/merchants-page'

export default function Page() {
  requireFeature('multiMerchant')
  return <MerchantsPage />
}
