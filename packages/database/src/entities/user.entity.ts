import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Account } from './account.entity'
import { UserRole } from './enums'
import { LoginLog } from './login-log.entity'
import { Session } from './session.entity'

import type { JsonValue } from './json'
import type { Relation } from 'typeorm'

@Index('users_email_idx', ['email'], { unique: true })
@Index('users_username_idx', ['username'], { unique: true })
@Entity('users')
export class User {
  @PrimaryColumn({ type: 'text', primaryKeyConstraintName: 'users_pkey' })
  id: string

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'text' })
  email: string

  @Column({ type: 'boolean', name: 'email_verified', default: false })
  emailVerified: boolean

  @Column({ type: 'text', nullable: true })
  image: string | null

  @Column({ type: 'enum', enum: UserRole, enumName: 'user_role', default: UserRole.USER })
  role: UserRole

  @Column({ type: 'boolean', nullable: true, default: false })
  banned: boolean | null

  @Column({ type: 'text', name: 'ban_reason', nullable: true })
  banReason: string | null

  @Column({ type: 'timestamp', precision: 6, name: 'ban_expires', nullable: true })
  banExpires: Date | null

  @Column({ type: 'text', default: '' })
  username: string

  @Column({ type: 'text', name: 'display_username', default: '' })
  displayUsername: string

  @Column({ type: 'varchar', length: 50, name: 'display_name', nullable: true })
  displayName: string | null

  @Column({ type: 'varchar', length: 500, nullable: true })
  bio: string | null

  @Column({ type: 'jsonb', default: () => "'{}'" })
  preferences: JsonValue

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

  @OneToMany(() => Account, (item) => item.user)
  accounts: Relation<Account[]>

  @OneToMany(() => Session, (item) => item.user)
  sessions: Relation<Session[]>

  @OneToMany(() => LoginLog, (item) => item.user)
  loginLogs: Relation<LoginLog[]>
}
