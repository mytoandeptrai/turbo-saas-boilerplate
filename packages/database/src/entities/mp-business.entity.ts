import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpBusinessWallet } from './mp-business-wallet.entity'
import { MpCreditAccount } from './mp-credit-account.entity'
import { MpMerchant } from './mp-merchant.entity'
import { MpOrder } from './mp-order.entity'
import { MpProduct } from './mp-product.entity'
import { MpTransaction } from './mp-transaction.entity'

import type { JsonValue } from './json'
import type { Relation } from 'typeorm'

@Index('mp_businesses_merchant_id_idx', ['merchantId'])
@Index('mp_businesses_owner_id_idx', ['ownerId'])
@Index('mp_businesses_signet_business_id_key', ['signetBusinessId'], { unique: true })
@Index('mp_businesses_slug_key', ['slug'], { unique: true })
@Index('mp_businesses_status_idx', ['status'])
@Entity('mp_businesses')
export class MpBusiness {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_businesses_pkey' })
  id: string

  @Column({ type: 'text', name: 'owner_id' })
  ownerId: string

  @Column({ type: 'text', name: 'signet_business_id' })
  signetBusinessId: string

  @Column({ type: 'text', name: 'signet_merchant_id' })
  signetMerchantId: string

  @Column({ type: 'uuid', name: 'merchant_id' })
  merchantId: string

  /** Signet API key, encrypted; never returned by the API */
  @Column({ type: 'text', name: 'api_key_enc', nullable: true })
  apiKeyEnc: string | null

  @Column({ type: 'varchar', length: 4, name: 'api_key_last4', nullable: true })
  apiKeyLast4: string | null

  /** At most one business of a merchant is connected at a time */
  @Column({ type: 'boolean', default: false })
  connected: boolean

  /** Where the next read of the SA transactions of this business resumes */
  @Column({ type: 'text', name: 'sync_cursor', nullable: true })
  syncCursor: string | null

  @Column({ type: 'timestamptz', precision: 6, name: 'last_synced_at', nullable: true })
  lastSyncedAt: Date | null

  /** Set by "Sync now" and cleared by the sync that serves it */
  @Column({ type: 'timestamptz', precision: 6, name: 'sync_requested_at', nullable: true })
  syncRequestedAt: Date | null

  /** Why the latest sync failed; null after a successful one */
  @Column({ type: 'text', name: 'sync_error', nullable: true })
  syncError: string | null

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'text' })
  slug: string

  @Column({ type: 'text', default: '' })
  description: string

  @Column({ type: 'text', default: 'general' })
  category: string

  @Column({ type: 'boolean', name: 'is_company', default: false })
  isCompany: boolean

  @Column({ type: 'text', default: 'pending' })
  status: string

  @Column({ type: 'jsonb', name: 'smart_accounts', default: () => "'{}'" })
  smartAccounts: JsonValue

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @UpdateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'updated_at',
  })
  updatedAt: Date

  @ManyToOne(() => MpMerchant, (item) => item.businesses, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'merchant_id', foreignKeyConstraintName: 'mp_businesses_merchant_id_fkey' })
  merchant: Relation<MpMerchant>

  @OneToMany(() => MpBusinessWallet, (item) => item.business)
  wallets: Relation<MpBusinessWallet[]>

  @OneToMany(() => MpProduct, (item) => item.business)
  products: Relation<MpProduct[]>

  @OneToMany(() => MpOrder, (item) => item.business)
  orders: Relation<MpOrder[]>

  @OneToMany(() => MpTransaction, (item) => item.business)
  transactions: Relation<MpTransaction[]>

  @OneToMany(() => MpCreditAccount, (item) => item.business)
  creditAccounts: Relation<MpCreditAccount[]>
}
