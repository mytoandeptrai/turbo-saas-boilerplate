'use client'

import { SignetConnectCard } from '@/features/seller/components/signet-connect-card'
import { SignetOverview } from '@/features/seller/components/signet-overview'
import { useSignet } from '@/features/seller/components/signet-provider'

export function SellerSettingsPage() {
  const { merchant, business } = useSignet()
  return business ? (
    <SignetOverview merchant={merchant} business={business} />
  ) : (
    <SignetConnectCard />
  )
}
