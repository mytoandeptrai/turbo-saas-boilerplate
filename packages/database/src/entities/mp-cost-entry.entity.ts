import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { MpPayout } from './mp-payout.entity'
import { MpTransaction } from './mp-transaction.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

@Index('mp_cost_entries_provider_payout_idx', ['providerId', 'payoutId'])
@Index('mp_cost_entries_transaction_idx', ['transactionId'])
@Entity('mp_cost_entries')
export class MpCostEntry {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_cost_entries_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'transaction_id' })
  transactionId: string

  @Column({ type: 'text' })
  kind: string

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: bigint

  @Column({ type: 'uuid', name: 'provider_id', nullable: true })
  providerId: string | null

  @Column({ type: 'uuid', name: 'payout_id', nullable: true })
  payoutId: string | null

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => MpTransaction, (item) => item.costEntries, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'transaction_id',
    foreignKeyConstraintName: 'mp_cost_entries_transaction_id_fkey',
  })
  transaction: Relation<MpTransaction>

  @ManyToOne(() => MpPayout, (item) => item.costEntries, {
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'payout_id', foreignKeyConstraintName: 'mp_cost_entries_payout_id_fkey' })
  payout: Relation<MpPayout | null>
}
