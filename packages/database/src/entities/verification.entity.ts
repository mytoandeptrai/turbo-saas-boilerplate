import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm'

@Index('verifications_identifier_idx', ['identifier'])
@Entity('verifications')
export class Verification {
  @PrimaryColumn({ type: 'text', primaryKeyConstraintName: 'verifications_pkey' })
  id: string

  @Column({ type: 'text' })
  identifier: string

  @Column({ type: 'text' })
  value: string

  @Column({ type: 'timestamptz', precision: 6, name: 'expires_at' })
  expiresAt: Date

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
