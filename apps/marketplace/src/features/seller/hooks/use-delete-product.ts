import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useDeleteProduct() {
  const t = useTranslations('seller.products')

  return $api.useMutation('delete', '/api/marketplace/seller/products/{productId}', {
    onSuccess: () => {
      toast.success(t('deleted'))
      void invalidateByPath('/api/marketplace/seller', '/api/marketplace/products')
    },
  })
}
