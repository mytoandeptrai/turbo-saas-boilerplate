import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useSetBusinessStatus() {
  const t = useTranslations('admin.merchants')

  return $api.useMutation('patch', '/api/marketplace/admin/businesses/{id}/status', {
    onSuccess: () => {
      toast.success(t('updated'))
      void invalidateByPath('/api/marketplace')
    },
  })
}
