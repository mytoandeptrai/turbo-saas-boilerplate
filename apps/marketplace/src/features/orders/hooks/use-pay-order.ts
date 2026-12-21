import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function usePayOrder() {
  const t = useTranslations('orders')

  return $api.useMutation('post', '/api/marketplace/orders/{id}/pay', {
    onSuccess: () => {
      toast.success(t('paid'))
      void invalidateByPath('/api/marketplace/orders', '/api/marketplace/transactions')
    },
  })
}
