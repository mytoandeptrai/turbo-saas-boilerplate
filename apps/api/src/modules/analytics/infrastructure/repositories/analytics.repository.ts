import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Article, Order } from '@workspace/database'
import { And, LessThan, MoreThanOrEqual } from 'typeorm'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  AnalyticsSummary,
  ArticleCategoryStatItem,
  ArticleCategoryStats,
  IAnalyticsQuery,
  MonthlyOverview,
  MonthlyOverviewItem,
} from '@/modules/analytics/application/ports/analytics.query.port'

const ARTICLE_CATEGORIES = ['tech', 'design', 'product', 'other'] as const

@Injectable()
export class AnalyticsRepositoryImpl implements IAnalyticsQuery {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}



  async getSummary(): Promise<AnalyticsSummary> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const [publishedToday, completedOrders] = await Promise.all([
      this.txHost.tx.getRepository(Article).countBy({
        status: 'published',
        publishedAt: And(MoreThanOrEqual(today), LessThan(tomorrow)),
      }),
      this.txHost.tx.getRepository(Order).countBy({ status: 'completed' }),
    ])

    return {
      publishedToday,
      completedOrders,
    }
  }

  async getMonthlyOverview(): Promise<MonthlyOverview> {
    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11)
    twelveMonthsAgo.setDate(1)
    twelveMonthsAgo.setHours(0, 0, 0, 0)

    const [newUsersRows, publishedArticlesRows, loginAttemptsRows] = await Promise.all([
      this.txHost.tx.query<{ month: string; count: number }[]>(
        `
        SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
               COUNT(*)::int AS count
        FROM users
        WHERE created_at >= $1
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
      `,
        [twelveMonthsAgo],
      ),
      this.txHost.tx.query<{ month: string; count: number }[]>(
        `
        SELECT TO_CHAR(DATE_TRUNC('month', published_at), 'YYYY-MM') AS month,
               COUNT(*)::int AS count
        FROM articles
        WHERE status = 'published'
          AND published_at >= $1
        GROUP BY DATE_TRUNC('month', published_at)
        ORDER BY DATE_TRUNC('month', published_at)
      `,
        [twelveMonthsAgo],
      ),
      this.txHost.tx.query<{ month: string; count: number }[]>(
        `
        SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
               COUNT(*)::int AS count
        FROM login_logs
        WHERE created_at >= $1
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
      `,
        [twelveMonthsAgo],
      ),
    ])

    const months: MonthlyOverviewItem[] = []
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      months.push({
        month: monthKey,
        newUsers: 0,
        publishedArticles: 0,
        loginAttempts: 0,
      })
    }

    const monthMap = new Map(months.map((m) => [m.month, m]))

    for (const row of newUsersRows) {
      const item = monthMap.get(row.month)
      if (item) item.newUsers = Number(row.count)
    }
    for (const row of publishedArticlesRows) {
      const item = monthMap.get(row.month)
      if (item) item.publishedArticles = Number(row.count)
    }
    for (const row of loginAttemptsRows) {
      const item = monthMap.get(row.month)
      if (item) item.loginAttempts = Number(row.count)
    }

    return { months }
  }

  async getArticleCategoryStats(): Promise<ArticleCategoryStats> {
    const rows = await this.txHost.tx
      .getRepository(Article)
      .createQueryBuilder('article')
      .select('article.category', 'category')
      .addSelect('COUNT(*)::int', 'count')
      .addSelect('COALESCE(SUM(article.viewCount), 0)::int', 'viewCount')
      .groupBy('article.category')
      .getRawMany<{ category: string; count: number; viewCount: number }>()

    const rowMap = new Map(rows.map((r) => [r.category, r]))

    const categories: ArticleCategoryStatItem[] = ARTICLE_CATEGORIES.map((cat) => {
      const row = rowMap.get(cat)
      return {
        category: cat,
        count: row?.count ?? 0,
        viewCount: Number(row?.viewCount ?? 0),
      }
    })

    return { categories }
  }
}
