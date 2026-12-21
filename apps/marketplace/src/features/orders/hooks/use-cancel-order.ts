import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useCancelOrder() {
  const t = useTranslations('orders')

  return $api.useMutation('post', '/api/marketplace/orders/{id}/cancel', {
    onSuccess: () => {
      toast.success(t('cancelled'))
      void invalidateByPath('/api/marketplace/orders', '/api/marketplace/transactions')
    },
  })
}
