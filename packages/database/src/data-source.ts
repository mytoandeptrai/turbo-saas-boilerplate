import 'reflect-metadata'
import { DataSource } from 'typeorm'

import { entities } from './entities'
import { migrations } from './migrations'

import type { DataSourceOptions } from 'typeorm'

export type CreateDataSourceOptions = {
  url?: string
  logging?: DataSourceOptions['logging']
  /** Connection pool size */
  poolSize?: number
}

export const MIGRATIONS_TABLE = 'typeorm_migrations'

/**
 * Shared TypeORM options. The schema is owned by migrations: `synchronize`
 * stays off in every environment.
 */
export function createDataSourceOptions(options: CreateDataSourceOptions = {}): DataSourceOptions {
  return {
    type: 'postgres',
    url: options.url ?? process.env.DATABASE_URL,
    entities,
    migrations,
    migrationsTableName: MIGRATIONS_TABLE,
    synchronize: false,
    // Primary keys default to the built-in gen_random_uuid(); no extension needed
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    logging: options.logging ?? false,
    poolSize: options.poolSize,
  }
}

export function createDataSource(options: CreateDataSourceOptions = {}): DataSource {
  return new DataSource(createDataSourceOptions(options))
}
