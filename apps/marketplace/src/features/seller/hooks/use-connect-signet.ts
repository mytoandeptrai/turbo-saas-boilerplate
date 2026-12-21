import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useConnectSignet() {
  const t = useTranslations('seller.settings')

  return $api.useMutation('post', '/api/marketplace/seller/signet', {
    onSuccess: (connection) => {
      toast.success(t('connected', { name: connection.business?.name ?? '' }))
      void invalidateByPath('/api/marketplace')
    },
  })
}
