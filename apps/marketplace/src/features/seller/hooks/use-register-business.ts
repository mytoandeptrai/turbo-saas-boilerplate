import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useRegisterBusiness() {
  const t = useTranslations('seller.business')

  return $api.useMutation('post', '/api/marketplace/seller/businesses', {
    onSuccess: () => {
      toast.success(t('registered'))
      void invalidateByPath('/api/marketplace/seller/businesses', '/api/marketplace/me')
    },
  })
}
