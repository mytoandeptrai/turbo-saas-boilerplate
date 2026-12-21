import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Article as ArticleRecord } from '@workspace/database'
import { MoreThan } from 'typeorm'

import { Article } from '@/modules/article/domain/aggregates/article.aggregate'
import { ArticleStatus } from '@/modules/article/domain/enums/article-status.enum'
import { Content } from '@/modules/article/domain/value-objects/content.vo'
import { Slug } from '@/modules/article/domain/value-objects/slug.vo'
import { Tags } from '@/modules/article/domain/value-objects/tags.vo'
import { Title } from '@/modules/article/domain/value-objects/title.vo'

import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  ArticleCursorQuery,
  ArticleCursorResult,
  ArticleListQuery,
  ArticleListResult,
  ArticleRepository,
} from '@/modules/article/application/ports/article.repository.port'
import type { ArticleCategory } from '@/modules/article/domain/aggregates/article.aggregate'
import type { ArticleDatabase } from '@workspace/database'
import type { FindOptionsWhere } from 'typeorm'

type ArticleRow = Omit<ArticleDatabase, 'searchVector'>

/**
 * TypeORM implementation of ArticleRepository
 *
 * searchVector is a tsvector column TypeORM never writes — maintained via raw SQL after upsert.
 */
@Injectable()
export class ArticleRepositoryImpl implements ArticleRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get articles() {
    return this.txHost.tx.getRepository(ArticleRecord)
  }

  async findAll(): Promise<Article[]> {
    const rows = await this.articles.find({ order: { createdAt: 'ASC' } })

    return rows.map((row) => this.toDomain(row))
  }

  async findCursor(query: ArticleCursorQuery): Promise<ArticleCursorResult> {
    const { pageSize, cursor } = query

    let where: FindOptionsWhere<ArticleRecord>[] | undefined
    if (cursor) {
      const decoded = JSON.parse(Buffer.from(cursor, 'base64').toString()) as {
        createdAt: string
        id: string
      }
      const cursorDate = new Date(decoded.createdAt)
      where = [
        { createdAt: MoreThan(cursorDate) },
        { createdAt: cursorDate, id: MoreThan(decoded.id) },
      ]
    }

    const rows = await this.articles.find({
      where,
      order: { createdAt: 'ASC', id: 'ASC' },
      take: pageSize + 1,
    })

    const hasMore = rows.length > pageSize
    const data = hasMore ? rows.slice(0, pageSize) : rows

    let nextCursor: string | null = null
    if (hasMore) {
      const last = data.at(-1)!
      nextCursor = Buffer.from(
        JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last.id }),
      ).toString('base64')
    }

    return {
      data: data.map((row) => this.toDomain(row)),
      nextCursor,
      hasMore,
    }
  }

  async findPaginated(query: ArticleListQuery): Promise<ArticleListResult> {
    const { page, pageSize, q } = query
    const offset = (page - 1) * pageSize

    if (q) {
      const [rows, countRows] = await Promise.all([
        this.txHost.tx.query<ArticleRow[]>(
          `
          SELECT id, title, content, slug, status, tags, category, author,
                 view_count AS "viewCount", is_pinned AS "isPinned",
                 created_at AS "createdAt", updated_at AS "updatedAt",
                 published_at AS "publishedAt"
          FROM articles
          WHERE search_vector @@ plainto_tsquery('english', $1)
          ORDER BY ts_rank(search_vector, plainto_tsquery('english', $1)) DESC
          LIMIT $2 OFFSET $3
        `,
          [q, pageSize, offset],
        ),
        this.txHost.tx.query<{ count: number }[]>(
          `
          SELECT COUNT(*)::int AS count
          FROM articles
          WHERE search_vector @@ plainto_tsquery('english', $1)
        `,
          [q],
        ),
      ])

      return {
        data: rows.map((row) => this.toDomain(row)),
        total: Number(countRows[0]?.count ?? 0),
      }
    }

    const [rows, total] = await this.articles.findAndCount({
      order: { createdAt: 'ASC' },
      take: pageSize,
      skip: offset,
    })

    return {
      data: rows.map((row) => this.toDomain(row)),
      total,
    }
  }

  async findById(id: string): Promise<Article | null> {
    const row = await this.articles.findOneBy({ id })
    return row ? this.toDomain(row) : null
  }

  async findBySlug(slug: string): Promise<Article | null> {
    const row = await this.articles.findOneBy({ slug })
    return row ? this.toDomain(row) : null
  }

  async save(article: Article): Promise<void> {
    const data = this.toPersistence(article)

    await this.articles
      .createQueryBuilder()
      .insert()
      .values(data)
      .orUpdate(
        [
          'title',
          'content',
          'slug',
          'status',
          'tags',
          'category',
          'author',
          'view_count',
          'is_pinned',
          'created_at',
          'updated_at',
          'published_at',
        ],
        ['id'],
      )
      .execute()

    await this.txHost.tx.query(
      `UPDATE articles
       SET search_vector = to_tsvector('english', $1 || ' ' || $2)
       WHERE id = $3::uuid`,
      [data.title, data.content, article.id],
    )
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.articles.delete({ id })
    return (result.affected ?? 0) > 0
  }

  async existsBySlug(slug: string): Promise<boolean> {
    return this.articles.existsBy({ slug })
  }

  // ========== Domain model <-> Database record mapping ==========

  private toDomain(row: ArticleRow): Article {
    return Article.reconstitute(
      row.id,
      Title.create(row.title),
      Content.create(row.content),
      Slug.create(row.slug),
      row.status as ArticleStatus,
      Tags.create(row.tags as string[]),
      row.category as ArticleCategory,
      row.author,
      row.viewCount,
      row.isPinned,
      row.createdAt,
      row.updatedAt,
      row.publishedAt,
    )
  }

  private toPersistence(article: Article) {
    return {
      id: article.id,
      title: article.title.value,
      content: article.content.value,
      slug: article.slug.value,
      status: article.status,
      tags: [...article.tags.value],
      category: article.category,
      author: article.author,
      viewCount: article.viewCount,
      isPinned: article.isPinned,
      createdAt: article.createdAt,
      updatedAt: article.updatedAt,
      publishedAt: article.publishedAt,
    }
  }
}
