import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm'

import { User } from './user.entity'

import type { Relation } from 'typeorm'

@Index('sessions_expires_at_idx', ['expiresAt'])
@Index('sessions_token_idx', ['token'], { unique: true })
@Index('sessions_user_id_idx', ['userId'])
@Entity('sessions')
export class Session {
  @PrimaryColumn({ type: 'text', primaryKeyConstraintName: 'sessions_pkey' })
  id: string

  @Column({ type: 'text', name: 'user_id' })
  userId: string

  @Column({ type: 'text' })
  token: string

  @Column({ type: 'timestamptz', precision: 6, name: 'expires_at' })
  expiresAt: Date

  @Column({ type: 'text', name: 'impersonated_by', nullable: true })
  impersonatedBy: string | null

  @Column({ type: 'text', name: 'ip_address', nullable: true })
  ipAddress: string | null

  @Column({ type: 'text', name: 'user_agent', nullable: true })
  userAgent: string | null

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

  @ManyToOne(() => User, (item) => item.sessions, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'sessions_user_id_fkey' })
  user: Relation<User>
}
