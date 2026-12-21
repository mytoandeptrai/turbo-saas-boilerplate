import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useSetProductStatus() {
  const t = useTranslations('admin.products')

  return $api.useMutation('patch', '/api/marketplace/admin/products/{id}/status', {
    onSuccess: () => {
      toast.success(t('updated'))
      void invalidateByPath('/api/marketplace')
    },
  })
}
