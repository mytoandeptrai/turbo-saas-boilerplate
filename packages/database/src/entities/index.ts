import { Account } from './account.entity'
import { Article } from './article.entity'
import { AuditLog } from './audit-log.entity'
import { Job } from './job.entity'
import { LoginLog } from './login-log.entity'
import { MpApiSource } from './mp-api-source.entity'
import { MpBusinessWallet } from './mp-business-wallet.entity'
import { MpBusiness } from './mp-business.entity'
import { MpCostEntry } from './mp-cost-entry.entity'
import { MpCreditAccount } from './mp-credit-account.entity'
import { MpCreditLedger } from './mp-credit-ledger.entity'
import { MpDataset } from './mp-dataset.entity'
import { MpMerchantMember } from './mp-merchant-member.entity'
import { MpMerchant } from './mp-merchant.entity'
import { MpOrder } from './mp-order.entity'
import { MpPayout } from './mp-payout.entity'
import { MpProduct } from './mp-product.entity'
import { MpProvider } from './mp-provider.entity'
import { MpSettings } from './mp-settings.entity'
import { MpSaTransaction } from './mp-sa-transaction.entity'
import { MpTransaction } from './mp-transaction.entity'
import { Order } from './order.entity'
import { Session } from './session.entity'
import { Todo } from './todo.entity'
import { User } from './user.entity'
import { Verification } from './verification.entity'

export {
  User,
  Account,
  Session,
  Verification,
  LoginLog,
  Todo,
  Article,
  Order,
  Job,
  AuditLog,
  MpMerchant,
  MpMerchantMember,
  MpBusiness,
  MpBusinessWallet,
  MpProvider,
  MpDataset,
  MpProduct,
  MpApiSource,
  MpOrder,
  MpCreditAccount,
  MpCreditLedger,
  MpSaTransaction,
  MpTransaction,
  MpCostEntry,
  MpPayout,
  MpSettings,
}

/** Every entity, for DataSource registration */
export const entities = [
  User,
  Account,
  Session,
  Verification,
  LoginLog,
  Todo,
  Article,
  Order,
  Job,
  AuditLog,
  MpMerchant,
  MpMerchantMember,
  MpBusiness,
  MpBusinessWallet,
  MpProvider,
  MpDataset,
  MpProduct,
  MpApiSource,
  MpOrder,
  MpCreditAccount,
  MpCreditLedger,
  MpSaTransaction,
  MpTransaction,
  MpCostEntry,
  MpPayout,
  MpSettings,
]
