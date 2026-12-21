import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpApiSource } from './mp-api-source.entity'
import { MpBusiness } from './mp-business.entity'
import { MpTransaction } from './mp-transaction.entity'
import { bigintTransformer } from './transformers'

import type { JsonValue } from './json'
import type { Relation } from 'typeorm'

@Index('mp_products_business_id_idx', ['businessId'])
@Index('mp_products_merchant_id_idx', ['merchantId'])
@Index('mp_products_slug_key', ['slug'], { unique: true })
@Index('mp_products_type_status_idx', ['productType', 'status'])
@Entity('mp_products')
export class MpProduct {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_products_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'merchant_id' })
  merchantId: string

  @Column({ type: 'uuid', name: 'business_id' })
  businessId: string

  @Column({ type: 'text' })
  slug: string

  @Column({ type: 'text', name: 'product_type' })
  productType: string

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'text', default: '' })
  description: string

  @Column({ type: 'text', default: 'general' })
  category: string

  @Column({ type: 'bigint', transformer: bigintTransformer })
  price: bigint

  @Column({ type: 'varchar', length: 8, default: 'USDC' })
  currency: string

  @Column({ type: 'text', default: 'base-sepolia' })
  network: string

  @Column({ type: 'text', name: 'pay_to' })
  payTo: string

  @Column({ type: 'varchar', length: 1, nullable: true })
  source: string | null

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  tags: string[]

  @Column({ type: 'varchar', length: 8, name: 'http_method', default: 'GET' })
  httpMethod: string

  /** The upstream URL takes one `<NAME>` path value supplied by the caller */
  @Column({ type: 'boolean', default: false })
  dynamic: boolean

  @Column({ type: 'text', array: true, name: 'dynamic_examples', default: () => "'{}'" })
  dynamicExamples: string[]

  @Column({ type: 'text', default: 'active' })
  status: string

  @Column({ type: 'integer', nullable: true })
  stock: number | null

  @Column({ type: 'text', name: 'image_url', nullable: true })
  imageUrl: string | null

  @Column({ type: 'integer', nullable: true })
  credits: number | null

  @Column({ type: 'jsonb', nullable: true })
  sample: JsonValue | null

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

  @ManyToOne(() => MpBusiness, (item) => item.products, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'business_id', foreignKeyConstraintName: 'mp_products_business_id_fkey' })
  business: Relation<MpBusiness>

  @OneToOne(() => MpApiSource, (item) => item.product)
  apiSource: Relation<MpApiSource | null>

  @OneToMany(() => MpTransaction, (item) => item.product)
  transactions: Relation<MpTransaction[]>
}
