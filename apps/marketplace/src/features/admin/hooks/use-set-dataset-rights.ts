import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useSetDatasetRights() {
  const t = useTranslations('admin.datasets')

  return $api.useMutation('patch', '/api/marketplace/admin/datasets/{id}/rights', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/admin', '/api/marketplace/seller')
    },
  })
}
