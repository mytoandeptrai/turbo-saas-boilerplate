import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'
import { invalidateByPath } from '@/lib/react-query'

export function usePayProvider() {
  const t = useTranslations('admin.reconciliation')

  return $api.useMutation('post', '/api/marketplace/admin/providers/{id}/payouts', {
    onSuccess: (payout) => {
      toast.success(t('paid', { amount: formatUsdc(payout.amount), provider: payout.providerName }))
      void invalidateByPath('/api/marketplace/admin')
    },
    // A rejected payout may mean the amount owed moved: reload it
    onError: () => void invalidateByPath('/api/marketplace/admin'),
  })
}
