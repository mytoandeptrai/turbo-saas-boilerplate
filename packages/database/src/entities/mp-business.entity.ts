import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpCreditAccount } from './mp-credit-account.entity'
import { MpOrder } from './mp-order.entity'
import { MpProduct } from './mp-product.entity'
import { MpTransaction } from './mp-transaction.entity'

import type { JsonValue } from './json'
import type { Relation } from 'typeorm'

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

  @Column({ type: 'text', name: 'merchant_id' })
  merchantId: string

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

  @OneToMany(() => MpProduct, (item) => item.business)
  products: Relation<MpProduct[]>

  @OneToMany(() => MpOrder, (item) => item.business)
  orders: Relation<MpOrder[]>

  @OneToMany(() => MpTransaction, (item) => item.business)
  transactions: Relation<MpTransaction[]>

  @OneToMany(() => MpCreditAccount, (item) => item.business)
  creditAccounts: Relation<MpCreditAccount[]>
}
