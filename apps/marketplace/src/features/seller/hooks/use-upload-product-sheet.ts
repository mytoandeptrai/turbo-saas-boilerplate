import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useUploadProductSheet() {
  return $api.useMutation('post', '/api/marketplace/seller/products/upload', {
    onSuccess: () => void invalidateByPath('/api/marketplace'),
  })
}
