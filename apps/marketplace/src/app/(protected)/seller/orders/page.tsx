import { requireFeature } from '@/config/features'
import { SellerOrdersPage } from '@/features/seller/seller-orders-page'

export default function Page() {
  requireFeature('ecommerce')
  // Orders belong to the multi-business seller area
  requireFeature('multiMerchant')
  return <SellerOrdersPage />
}
