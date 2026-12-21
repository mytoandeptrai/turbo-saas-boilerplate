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

@Index('accounts_provider_account_idx', ['providerId', 'accountId'], { unique: true })
@Index('accounts_userId_idx', ['userId'])
@Entity('accounts')
export class Account {
  @PrimaryColumn({ type: 'text', primaryKeyConstraintName: 'accounts_pkey' })
  id: string

  @Column({ type: 'text', name: 'user_id' })
  userId: string

  @Column({ type: 'text', name: 'account_id' })
  accountId: string

  @Column({ type: 'text', name: 'provider_id' })
  providerId: string

  @Column({ type: 'text', name: 'access_token', nullable: true })
  accessToken: string | null

  @Column({ type: 'text', name: 'refresh_token', nullable: true })
  refreshToken: string | null

  @Column({ type: 'text', name: 'id_token', nullable: true })
  idToken: string | null

  @Column({ type: 'timestamptz', precision: 6, name: 'access_token_expires_at', nullable: true })
  accessTokenExpiresAt: Date | null

  @Column({ type: 'timestamptz', precision: 6, name: 'refresh_token_expires_at', nullable: true })
  refreshTokenExpiresAt: Date | null

  @Column({ type: 'text', nullable: true })
  scope: string | null

  @Column({ type: 'text', nullable: true })
  password: string | null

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

  @ManyToOne(() => User, (item) => item.accounts, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'accounts_user_id_fkey' })
  user: Relation<User>
}
