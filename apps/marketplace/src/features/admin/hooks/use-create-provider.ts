import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useCreateProvider() {
  const t = useTranslations('admin.providers')

  return $api.useMutation('post', '/api/marketplace/admin/providers', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/admin', '/api/marketplace/seller')
    },
  })
}
