import { Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryColumn } from 'typeorm'

import { MpDataset } from './mp-dataset.entity'
import { MpProduct } from './mp-product.entity'
import { MpProvider } from './mp-provider.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

@Entity('mp_api_sources')
export class MpApiSource {
  @PrimaryColumn({
    type: 'uuid',
    name: 'product_id',
    primaryKeyConstraintName: 'mp_api_sources_pkey',
  })
  productId: string

  @Column({ type: 'text', name: 'upstream_url' })
  upstreamUrl: string

  @Column({ type: 'text', name: 'auth_header', nullable: true })
  authHeader: string | null

  /** Upstream credential, encrypted */
  @Column({ type: 'text', name: 'auth_value_enc', nullable: true })
  authValueEnc: string | null

  @Column({ type: 'uuid', name: 'provider_id', nullable: true })
  providerId: string | null

  @Column({ type: 'uuid', name: 'dataset_id', nullable: true })
  datasetId: string | null

  @Column({ type: 'integer', name: 'share_bps', nullable: true })
  shareBps: number | null

  @Column({ type: 'bigint', transformer: bigintTransformer, name: 'unit_cost', default: 0 })
  unitCost: bigint

  @Column({ type: 'integer', name: 'cache_ttl', default: 60 })
  cacheTtl: number

  @Column({ type: 'integer', name: 'timeout_ms', default: 10_000 })
  timeoutMs: number

  @OneToOne(() => MpProduct, (item) => item.apiSource, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'product_id', foreignKeyConstraintName: 'mp_api_sources_product_id_fkey' })
  product: Relation<MpProduct>

  @ManyToOne(() => MpProvider, (item) => item.apiSources, {
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'provider_id', foreignKeyConstraintName: 'mp_api_sources_provider_id_fkey' })
  provider: Relation<MpProvider | null>

  @ManyToOne(() => MpDataset, (item) => item.apiSources, {
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'dataset_id', foreignKeyConstraintName: 'mp_api_sources_dataset_id_fkey' })
  dataset: Relation<MpDataset | null>
}
