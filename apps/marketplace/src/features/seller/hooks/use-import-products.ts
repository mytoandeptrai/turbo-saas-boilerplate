import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useImportProducts() {
  return $api.useMutation(
    'post',
    '/api/marketplace/seller/businesses/{businessId}/products/import',
    {
      onSuccess: () =>
        void invalidateByPath('/api/marketplace/seller', '/api/marketplace/products'),
    },
  )
}
