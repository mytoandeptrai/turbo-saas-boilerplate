import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import type { JsonValue } from './json'

@Index('jobs_status_idx', ['status'])
@Index('jobs_type_idx', ['type'])
@Entity('jobs')
export class Job {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'jobs_pkey' })
  id: string

  @Column({ type: 'text' })
  type: string

  @Column({ type: 'text', default: 'pending' })
  status: string

  @Column({ type: 'jsonb', default: () => "'{}'" })
  payload: JsonValue

  @Column({ type: 'jsonb', nullable: true })
  result: JsonValue | null

  @Column({ type: 'jsonb', nullable: true })
  error: JsonValue | null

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
