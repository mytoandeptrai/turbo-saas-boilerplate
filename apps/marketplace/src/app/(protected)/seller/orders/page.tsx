import { requireFeature } from '@/config/features'
import { SellerOrdersPage } from '@/features/seller/seller-orders-page'

export default function Page() {
  requireFeature('ecommerce')
  return <SellerOrdersPage />
}
