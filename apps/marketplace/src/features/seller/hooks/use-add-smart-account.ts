import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useAddSmartAccount() {
  const t = useTranslations('seller.business')

  return $api.useMutation(
    'post',
    '/api/marketplace/seller/businesses/{businessId}/smart-accounts',
    {
      onSuccess: () => {
        toast.success(t('accountAdded'))
        void invalidateByPath('/api/marketplace/seller/businesses')
      },
    },
  )
}
