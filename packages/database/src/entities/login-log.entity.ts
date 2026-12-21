import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm'

import { LoginStatus } from './enums'
import { User } from './user.entity'

import type { Relation } from 'typeorm'

@Index('login_logs_created_at_idx', ['createdAt'])
@Index('login_logs_user_id_idx', ['userId'])
@Entity('login_logs')
export class LoginLog {
  @PrimaryColumn({ type: 'text', primaryKeyConstraintName: 'login_logs_pkey' })
  id: string

  @Column({ type: 'text', name: 'user_id', nullable: true })
  userId: string | null

  @Column({ type: 'text' })
  email: string

  @Column({ type: 'enum', enum: LoginStatus, enumName: 'login_status' })
  status: LoginStatus

  @Column({ type: 'text', name: 'ip_address', nullable: true })
  ipAddress: string | null

  @Column({ type: 'text', name: 'user_agent', nullable: true })
  userAgent: string | null

  @Column({ type: 'text', name: 'fail_reason', nullable: true })
  failReason: string | null

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date

  @ManyToOne(() => User, (item) => item.loginLogs, { onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'login_logs_user_id_fkey' })
  user: Relation<User | null>
}
