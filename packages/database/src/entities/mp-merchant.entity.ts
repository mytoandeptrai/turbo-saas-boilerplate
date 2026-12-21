import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpBusiness } from './mp-business.entity'
import { MpMerchantMember } from './mp-merchant-member.entity'

import type { Relation } from 'typeorm'

/** The tenant: every business, product and transaction belongs to one merchant */
@Index('mp_merchants_signet_merchant_id_key', ['signetMerchantId'], { unique: true })
@Entity('mp_merchants')
export class MpMerchant {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_merchants_pkey' })
  id: string

  /** Set by the first Signet connection; later connections must match it */
  @Column({ type: 'text', name: 'signet_merchant_id', nullable: true })
  signetMerchantId: string | null

  @Column({ type: 'text' })
  name: string

  @CreateDateColumn({ type: 'timestamptz', precision: 6, name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ type: 'timestamptz', precision: 6, name: 'updated_at' })
  updatedAt: Date

  @OneToMany(() => MpBusiness, (item) => item.merchant)
  businesses: Relation<MpBusiness[]>

  @OneToMany(() => MpMerchantMember, (item) => item.merchant)
  members: Relation<MpMerchantMember[]>
}
