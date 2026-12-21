import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

/** Buys a prepaid credit package; callers add their own success message */
export function useTopUp() {
  return $api.useMutation('post', '/api/marketplace/credits/top-up', {
    onSuccess: () =>
      void invalidateByPath('/api/marketplace/credits', '/api/marketplace/transactions'),
    // A rejected purchase may mean the price moved: reload the packages
    onError: () => void invalidateByPath('/api/marketplace/products'),
  })
}
