import { requireFeature } from '@/config/features'
import { CartPage } from '@/features/cart/cart-page'

export default function Page() {
  requireFeature('ecommerce')
  return <CartPage />
}
