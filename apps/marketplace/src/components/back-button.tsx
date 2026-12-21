'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'

export function BackButton() {
  const t = useTranslations('errors')
  const router = useRouter()
  return (
    <Button variant="outline" onClick={() => router.back()}>
      {t('back')}
    </Button>
  )
}
