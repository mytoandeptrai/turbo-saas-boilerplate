import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { MpApiSource } from './mp-api-source.entity'
import { MpDataset } from './mp-dataset.entity'
import { MpPayout } from './mp-payout.entity'

import type { Relation } from 'typeorm'

@Index('mp_providers_name_key', ['name'], { unique: true })
@Entity('mp_providers')
export class MpProvider {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_providers_pkey' })
  id: string

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'text', name: 'contract_ref', default: '' })
  contractRef: string

  @Column({ type: 'integer', name: 'share_bps', default: 0 })
  shareBps: number

  @Column({ type: 'text', name: 'payout_address', default: '' })
  payoutAddress: string

  @Column({ type: 'text', default: 'active' })
  status: string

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

  @OneToMany(() => MpDataset, (item) => item.provider)
  datasets: Relation<MpDataset[]>

  @OneToMany(() => MpApiSource, (item) => item.provider)
  apiSources: Relation<MpApiSource[]>

  @OneToMany(() => MpPayout, (item) => item.provider)
  payouts: Relation<MpPayout[]>
}
