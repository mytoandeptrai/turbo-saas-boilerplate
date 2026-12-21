import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useUpdateBusiness() {
  const t = useTranslations('seller.business')

  return $api.useMutation('patch', '/api/marketplace/seller/businesses/{businessId}', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/seller/businesses', '/api/marketplace/businesses')
    },
  })
}
