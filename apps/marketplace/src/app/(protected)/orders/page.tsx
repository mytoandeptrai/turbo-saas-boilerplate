import { requireFeature } from '@/config/features'
import { OrdersPage } from '@/features/orders/orders-page'

export default function Page() {
  requireFeature('ecommerce')
  return <OrdersPage />
}
