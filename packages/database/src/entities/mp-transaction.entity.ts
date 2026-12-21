import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { MpBusiness } from './mp-business.entity'
import { MpCostEntry } from './mp-cost-entry.entity'
import { MpProduct } from './mp-product.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

@Index('mp_transactions_biz_tx_id_key', ['bizTxId'], { unique: true })
@Index('mp_transactions_business_idx', ['businessId', 'createdAt'])
@Index('mp_transactions_created_at_idx', ['createdAt'])
@Index('mp_transactions_idempotency_key_key', ['idempotencyKey'], { unique: true })
@Index('mp_transactions_merchant_idx', ['merchantId', 'createdAt'])
@Index('mp_transactions_payer_idx', ['payer'])
@Index('mp_transactions_tx_hash_idx', ['txHash'])
@Entity('mp_transactions')
export class MpTransaction {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_transactions_pkey' })
  id: string

  @Column({ type: 'text', name: 'biz_tx_id' })
  bizTxId: string

  @Column({ type: 'text', name: 'idempotency_key' })
  idempotencyKey: string

  @Column({ type: 'uuid', name: 'merchant_id' })
  merchantId: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'uuid', name: 'product_id', nullable: true })
  productId: string | null

  /** Name of the product once it has been removed from the catalog */
  @Column({ type: 'text', name: 'product_name', nullable: true })
  productName: string | null

  @Column({ type: 'uuid', name: 'order_id', nullable: true })
  orderId: string | null

  @Column({ type: 'text' })
  kind: string

  @Column({ type: 'varchar', length: 1, nullable: true })
  source: string | null

  @Column({ type: 'text' })
  payer: string

  @Column({ type: 'text', name: 'pay_to' })
  payTo: string

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: bigint

  @Column({ type: 'integer', name: 'credits_used', default: 0 })
  creditsUsed: number

  @Column({ type: 'bigint', transformer: bigintTransformer, default: 0 })
  revenue: bigint

  @Column({ type: 'bigint', transformer: bigintTransformer, name: 'signet_fee', default: 0 })
  signetFee: bigint

  @Column({ type: 'text' })
  status: string

  @Column({ type: 'boolean', name: 'cache_hit', default: false })
  cacheHit: boolean

  @Column({ type: 'text', name: 'tx_hash', nullable: true })
  txHash: string | null

  /** pending | matched | missing_onchain; null when nothing was settled on chain */
  @Column({ type: 'text', name: 'reconcile_status', nullable: true })
  reconcileStatus: string | null

  @Column({ type: 'text', name: 'failure_reason', nullable: true })
  failureReason: string | null

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => MpBusiness, (item) => item.transactions, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'business_id', foreignKeyConstraintName: 'mp_transactions_business_id_fkey' })
  business: Relation<MpBusiness>

  @ManyToOne(() => MpProduct, (item) => item.transactions, {
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id', foreignKeyConstraintName: 'mp_transactions_product_id_fkey' })
  product: Relation<MpProduct | null>

  @OneToMany(() => MpCostEntry, (item) => item.transaction)
  costEntries: Relation<MpCostEntry[]>
}
