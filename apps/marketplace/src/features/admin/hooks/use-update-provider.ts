import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath } from '@/lib/react-query'

export function useUpdateProvider() {
  const t = useTranslations('admin.providers')

  return $api.useMutation('patch', '/api/marketplace/admin/providers/{id}', {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidateByPath('/api/marketplace/admin', '/api/marketplace/seller')
    },
  })
}
