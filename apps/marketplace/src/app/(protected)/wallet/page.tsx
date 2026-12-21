import { requireFeature } from '@/config/features'
import { WalletPage } from '@/features/wallet/wallet-page'

export default function Page() {
  requireFeature('credits')
  return <WalletPage />
}
