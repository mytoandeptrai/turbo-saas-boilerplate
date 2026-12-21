import { features } from '@/config/features'
import { SellerRevenuePage } from '@/features/seller/seller-revenue-page'
import { SellerTransactionsPage } from '@/features/seller/seller-transactions-page'

export default function Page() {
  return features.multiMerchant ? <SellerTransactionsPage /> : <SellerRevenuePage />
}
