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

import { MpCostEntry } from './mp-cost-entry.entity'
import { MpProvider } from './mp-provider.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

@Index('mp_payouts_provider_id_idx', ['providerId'])
@Entity('mp_payouts')
export class MpPayout {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_payouts_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'provider_id' })
  providerId: string

  @Column({ type: 'timestamptz', precision: 6, name: 'period_start' })
  periodStart: Date

  @Column({ type: 'timestamptz', precision: 6, name: 'period_end' })
  periodEnd: Date

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: bigint

  @Column({ type: 'integer', name: 'entry_count' })
  entryCount: number

  @Column({ type: 'text', name: 'tx_hash' })
  txHash: string

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => MpProvider, (item) => item.payouts, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'provider_id', foreignKeyConstraintName: 'mp_payouts_provider_id_fkey' })
  provider: Relation<MpProvider>

  @OneToMany(() => MpCostEntry, (item) => item.payout)
  costEntries: Relation<MpCostEntry[]>
}
