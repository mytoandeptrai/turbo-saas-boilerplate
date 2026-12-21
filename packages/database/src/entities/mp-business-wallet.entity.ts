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

import type { Relation } from 'typeorm'

/** A receiving wallet of a business, as reported by Signet */
@Index('mp_business_wallets_business_network_address_key', ['businessId', 'network', 'address'], {
  unique: true,
})
@Entity('mp_business_wallets')
export class MpBusinessWallet {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_business_wallets_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'text' })
  network: string

  @Column({ type: 'text' })
  address: string

  @CreateDateColumn({ type: 'timestamptz', precision: 6, name: 'created_at' })
  createdAt: Date

  @ManyToOne(() => MpBusiness, (item) => item.wallets, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    name: 'business_id',
    foreignKeyConstraintName: 'mp_business_wallets_business_id_fkey',
  })
  business: Relation<MpBusiness>
}
