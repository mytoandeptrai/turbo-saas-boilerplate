import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useSyncSaTransactions() {
  const t = useTranslations('seller.revenue.sync')

  return $api.useMutation('post', '/api/marketplace/seller/businesses/{businessId}/sync', {
    onSuccess: (status) => {
      if (status.syncError) toast.error(t('failed'))
      else toast.success(t('done'))
      void invalidateByPath('/api/marketplace/seller/businesses')
    },
  })
}
