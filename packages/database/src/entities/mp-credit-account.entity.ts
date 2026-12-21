import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpBusiness } from './mp-business.entity'
import { MpCreditLedger } from './mp-credit-ledger.entity'

import type { Relation } from 'typeorm'

@Index('mp_credit_accounts_business_payer_idx', ['businessId', 'payer'], { unique: true })
@Entity('mp_credit_accounts')
export class MpCreditAccount {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_credit_accounts_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'text' })
  payer: string

  @Column({ type: 'integer', default: 0 })
  balance: number

  @UpdateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'updated_at',
  })
  updatedAt: Date

  @ManyToOne(() => MpBusiness, (item) => item.creditAccounts, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'business_id',
    foreignKeyConstraintName: 'mp_credit_accounts_business_id_fkey',
  })
  business: Relation<MpBusiness>

  @OneToMany(() => MpCreditLedger, (item) => item.account)
  ledger: Relation<MpCreditLedger[]>
}
