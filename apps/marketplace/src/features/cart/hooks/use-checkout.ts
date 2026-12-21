import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { appPaths } from '@/config/app-paths'
import { $api } from '@/lib/api'
import { clearCart } from '@/lib/cart'
import { invalidateByPath } from '@/lib/react-query'

export function useCheckout() {
  const t = useTranslations('cart')
  const router = useRouter()

  return $api.useMutation('post', '/api/marketplace/orders', {
    onSuccess: (result) => {
      clearCart()
      void invalidateByPath('/api/marketplace/orders')
      toast.success(t('ordersCreated', { count: result.data.length }))
      router.push(appPaths.orders.href)
    },
  })
}
