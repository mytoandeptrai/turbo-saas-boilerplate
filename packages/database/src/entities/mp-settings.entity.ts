import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm'

@Entity('mp_settings')
export class MpSettings {
  @PrimaryColumn({ type: 'text', default: 'default', primaryKeyConstraintName: 'mp_settings_pkey' })
  id: string

  @Column({ type: 'integer', name: 'platform_fee_bps', default: 200 })
  platformFeeBps: number

  @Column({ type: 'integer', name: 'signet_fee_bps', default: 50 })
  signetFeeBps: number

  @Column({ type: 'integer', name: 'commission_bps', default: 1000 })
  commissionBps: number

  @UpdateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'updated_at',
  })
  updatedAt: Date
}
