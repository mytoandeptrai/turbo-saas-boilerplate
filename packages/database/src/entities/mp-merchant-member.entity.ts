import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm'

import { MpMerchant } from './mp-merchant.entity'

import type { Relation } from 'typeorm'

/** Links a user account to the one merchant it administers */
@Index('mp_merchant_members_merchant_id_idx', ['merchantId'])
@Entity('mp_merchant_members')
export class MpMerchantMember {
  @PrimaryColumn({
    type: 'text',
    name: 'user_id',
    primaryKeyConstraintName: 'mp_merchant_members_pkey',
  })
  userId: string

  @Column({ type: 'uuid', name: 'merchant_id' })
  merchantId: string

  @CreateDateColumn({ type: 'timestamptz', precision: 6, name: 'created_at' })
  createdAt: Date

  @ManyToOne(() => MpMerchant, (item) => item.members, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    name: 'merchant_id',
    foreignKeyConstraintName: 'mp_merchant_members_merchant_id_fkey',
  })
  merchant: Relation<MpMerchant>
}
