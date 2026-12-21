import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import type { JsonValue } from './json'

// GIN index created by the migration; TypeORM cannot describe it
@Index('articles_search_vector_idx', { synchronize: false })
@Index('articles_slug_idx', ['slug'])
@Index('articles_slug_key', ['slug'], { unique: true })
@Index('articles_status_idx', ['status'])
@Entity('articles')
export class Article {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'articles_pkey' })
  id: string

  @Column({ type: 'text' })
  title: string

  @Column({ type: 'text' })
  content: string

  @Column({ type: 'text' })
  slug: string

  @Column({ type: 'text', default: 'draft' })
  status: string

  @Column({ type: 'jsonb', default: () => "'[]'" })
  tags: JsonValue

  @Column({ type: 'text', default: 'other' })
  category: string

  @Column({ type: 'text', default: '' })
  author: string

  @Column({ type: 'integer', name: 'view_count', default: 0 })
  viewCount: number

  @Column({ type: 'boolean', name: 'is_pinned', default: false })
  isPinned: boolean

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

  @Column({ type: 'timestamptz', precision: 6, name: 'published_at', nullable: true })
  publishedAt: Date | null

  // Maintained with raw SQL (full-text search); never selected by default
  @Column({
    type: 'tsvector',
    name: 'search_vector',
    select: false,
    insert: false,
    update: false,
    default: () => "''",
  })
  searchVector: string
}
