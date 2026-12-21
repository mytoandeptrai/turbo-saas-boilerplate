import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useCreateDataset() {
  const t = useTranslations('admin.datasets')

  return $api.useMutation('post', '/api/marketplace/admin/datasets', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/admin', '/api/marketplace/seller')
    },
  })
}
