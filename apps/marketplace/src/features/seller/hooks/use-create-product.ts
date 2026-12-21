import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useCreateProduct() {
  const t = useTranslations('seller.products.form')

  return $api.useMutation('post', '/api/marketplace/seller/businesses/{businessId}/products', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/seller', '/api/marketplace/products')
    },
  })
}
