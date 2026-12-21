import { requireFeature } from '@/config/features'
import { SellerBusinessPage } from '@/features/seller/seller-business-page'

export default function Page() {
  requireFeature('multiMerchant')
  return <SellerBusinessPage />
}
