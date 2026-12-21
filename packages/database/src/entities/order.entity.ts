import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import type { JsonValue } from './json'

@Index('orders_status_idx', ['status'])
@Index('orders_user_id_idx', ['userId'])
@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'orders_pkey' })
  id: string

  @Column({ type: 'text', name: 'user_id' })
  userId: string

  @Column({ type: 'text', default: 'pending_payment' })
  status: string

  @Column({ type: 'jsonb', default: () => "'[]'" })
  items: JsonValue

  @Column({ type: 'numeric', precision: 10, scale: 2, name: 'total_amount' })
  totalAmount: string

  @Column({ type: 'varchar', length: 3, default: 'CNY' })
  currency: string

  @Column({ type: 'integer', default: 0 })
  version: number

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
}
