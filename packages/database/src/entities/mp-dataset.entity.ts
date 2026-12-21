import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { MpApiSource } from './mp-api-source.entity'
import { MpProvider } from './mp-provider.entity'
import { bigintTransformer } from './transformers'

import type { Relation } from 'typeorm'

@Index('mp_datasets_provider_id_idx', ['providerId'])
@Entity('mp_datasets')
export class MpDataset {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'mp_datasets_pkey' })
  id: string

  @Column({ type: 'uuid', name: 'provider_id' })
  providerId: string

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'bigint', transformer: bigintTransformer, name: 'acquisition_cost' })
  acquisitionCost: bigint

  @Column({ type: 'text', default: '' })
  rights: string

  @Column({ type: 'text', name: 'rights_status', default: 'pending' })
  rightsStatus: string

  @Column({ type: 'text', name: 'storage_ref' })
  storageRef: string

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => MpProvider, (item) => item.datasets, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'provider_id', foreignKeyConstraintName: 'mp_datasets_provider_id_fkey' })
  provider: Relation<MpProvider>

  @OneToMany(() => MpApiSource, (item) => item.dataset)
  apiSources: Relation<MpApiSource[]>
}
