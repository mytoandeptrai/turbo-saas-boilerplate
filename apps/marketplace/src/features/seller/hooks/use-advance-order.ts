import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useAdvanceOrder() {
  const t = useTranslations('seller.orders')

  return $api.useMutation('patch', '/api/marketplace/seller/orders/{orderId}/status', {
    onSuccess: () => {
      toast.success(t('updated'))
      void invalidateByPath('/api/marketplace/seller/businesses/{businessId}/orders')
    },
  })
}
