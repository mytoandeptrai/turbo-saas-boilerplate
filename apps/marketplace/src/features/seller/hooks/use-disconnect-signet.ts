import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useDisconnectSignet() {
  const t = useTranslations('seller.settings')

  return $api.useMutation('delete', '/api/marketplace/seller/signet', {
    onSuccess: () => {
      toast.success(t('disconnected'))
      void invalidateByPath('/api/marketplace')
    },
  })
}
