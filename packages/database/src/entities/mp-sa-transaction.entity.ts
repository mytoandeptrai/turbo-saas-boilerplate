import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { MpBusiness } from './mp-business.entity'
import { MpTransaction } from './mp-transaction.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

/** An incoming transfer on a receiving wallet (SA), as reported by Signet */
@Index('mp_sa_transactions_tx_hash_log_index_key', ['txHash', 'logIndex'], { unique: true })
@Index('mp_sa_transactions_business_idx', ['businessId', 'blockTimestamp'])
@Entity('mp_sa_transactions')
export class MpSaTransaction {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_sa_transactions_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'text', name: 'sa_address' })
  saAddress: string

  @Column({ type: 'text', name: 'tx_hash' })
  txHash: string

  @Column({ type: 'integer', name: 'log_index' })
  logIndex: number

  @Column({ type: 'text', name: 'from_address' })
  fromAddress: string

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: bigint

  @Column({ type: 'text' })
  asset: string

  @Column({ type: 'bigint', transformer: bigintTransformer, name: 'block_number' })
  blockNumber: bigint

  @Column({ type: 'timestamptz', precision: 6, name: 'block_timestamp' })
  blockTimestamp: Date

  /** The marketplace transaction this transfer paid for; null for an unknown incoming transfer */
  @Column({ type: 'uuid', name: 'matched_transaction_id', nullable: true })
  matchedTransactionId: string | null

  @CreateDateColumn({ type: 'timestamptz', precision: 6, name: 'created_at' })
  createdAt: Date

  @ManyToOne(() => MpBusiness, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    name: 'business_id',
    foreignKeyConstraintName: 'mp_sa_transactions_business_id_fkey',
  })
  business: Relation<MpBusiness>

  @ManyToOne(() => MpTransaction, { onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({
    name: 'matched_transaction_id',
    foreignKeyConstraintName: 'mp_sa_transactions_matched_transaction_id_fkey',
  })
  matchedTransaction: Relation<MpTransaction | null>
}
