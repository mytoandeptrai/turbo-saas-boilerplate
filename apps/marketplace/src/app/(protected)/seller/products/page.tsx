import { features } from '@/config/features'
import { SellerProductsPage } from '@/features/seller/seller-products-page'
import { SellerSheetProductsPage } from '@/features/seller/seller-sheet-products-page'

export default function Page() {
  return features.multiMerchant ? <SellerProductsPage /> : <SellerSheetProductsPage />
}
