import { Injectable } from '@nestjs/common'

import { DataSource } from 'typeorm'

import type { HealthIndicatorResult } from '@nestjs/terminus'

/**
 * Database health indicator
 *
 * Verifies the database connection by executing a simple SELECT 1 query
 */
@Injectable()
export class DatabaseHealthIndicator {
  constructor(private readonly dataSource: DataSource) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      await this.dataSource.query('SELECT 1')

      return {
        [key]: {
          status: 'up' as const,
          message: 'Database is available',
        },
      }
    } catch (error) {
      return {
        [key]: {
          status: 'down' as const,
          message: error instanceof Error ? error.message : 'Database check failed',
        },
      }
    }
  }
}
