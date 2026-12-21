import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { MpCreditAccount } from './mp-credit-account.entity'

import type { Relation } from 'typeorm'

@Index('mp_credit_ledger_account_idx', ['accountId', 'createdAt'])
@Entity('mp_credit_ledger')
export class MpCreditLedger {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_credit_ledger_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'account_id' })
  accountId: string

  @Column({ type: 'text' })
  kind: string

  @Column({ type: 'integer' })
  amount: number

  @Column({ type: 'text', default: '' })
  reference: string

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => MpCreditAccount, (item) => item.ledger, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'account_id', foreignKeyConstraintName: 'mp_credit_ledger_account_id_fkey' })
  account: Relation<MpCreditAccount>
}
