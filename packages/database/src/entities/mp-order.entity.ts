import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpBusiness } from './mp-business.entity'
import { bigintTransformer } from './transformers'

import type { JsonValue } from './json'
import type { Relation } from 'typeorm'

@Index('mp_orders_business_status_idx', ['businessId', 'status'])
@Index('mp_orders_order_no_key', ['orderNo'], { unique: true })
@Index('mp_orders_payer_idx', ['payer'])
@Entity('mp_orders')
export class MpOrder {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_orders_pkey' })
  id: string

  @Column({ type: 'text', name: 'order_no' })
  orderNo: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'text' })
  payer: string

  @Column({ type: 'text', name: 'customer_name' })
  customerName: string

  @Column({ type: 'text', name: 'customer_email' })
  customerEmail: string

  @Column({ type: 'text', name: 'shipping_address' })
  shippingAddress: string

  @Column({ type: 'text', default: 'init' })
  status: string

  @Column({ type: 'jsonb', default: () => "'[]'" })
  items: JsonValue

  @Column({ type: 'bigint', transformer: bigintTransformer })
  total: bigint

  @Column({ type: 'text', name: 'tx_hash', nullable: true })
  txHash: string | null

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

  @ManyToOne(() => MpBusiness, (item) => item.orders, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'business_id', foreignKeyConstraintName: 'mp_orders_business_id_fkey' })
  business: Relation<MpBusiness>
}
