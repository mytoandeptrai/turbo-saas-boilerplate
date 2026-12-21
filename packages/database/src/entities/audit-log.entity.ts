import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'

import type { JsonValue } from './json'

@Index('audit_logs_action_idx', ['action'])
@Index('audit_logs_actor_id_idx', ['actorId'])
@Index('audit_logs_created_at_idx', ['createdAt'])
@Index('audit_logs_occurred_at_idx', ['occurredAt'])
@Index('audit_logs_resource_idx', ['resourceType', 'resourceId'])
@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'audit_logs_pkey' })
  id: string

  @Column({ type: 'text' })
  action: string

  @Column({ type: 'text', name: 'actor_id', nullable: true })
  actorId: string | null

  @Column({ type: 'text', name: 'actor_email', nullable: true })
  actorEmail: string | null

  @Column({ type: 'text', name: 'actor_name', nullable: true })
  actorName: string | null

  @Column({ type: 'text', name: 'resource_type', nullable: true })
  resourceType: string | null

  @Column({ type: 'text', name: 'resource_id', nullable: true })
  resourceId: string | null

  @Column({ type: 'jsonb', nullable: true })
  before: JsonValue | null

  @Column({ type: 'jsonb', nullable: true })
  after: JsonValue | null

  @Column({ type: 'jsonb', nullable: true })
  detail: JsonValue | null

  @Column({ type: 'text', name: 'ip_address', nullable: true })
  ipAddress: string | null

  @Column({ type: 'text', name: 'user_agent', nullable: true })
  userAgent: string | null

  @Column({ type: 'text', name: 'request_id', nullable: true })
  requestId: string | null

  @Column({ type: 'timestamptz', precision: 6, name: 'occurred_at', nullable: true })
  occurredAt: Date | null

  @CreateDateColumn({
    type: 'timestamptz',
    precision: 6,
    name: 'created_at',
  })
  createdAt: Date
}
