import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { createDataSourceOptions } from '@workspace/database'

import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'

import { TypeOrmUnitOfWork } from './typeorm-unit-of-work.js'

import type { Env } from '@/app/config/env.schema'

/**
 * Global TypeORM database module
 *
 * Owns the DataSource (connect/disconnect lifecycle) and the unit of work for
 * use cases that must commit several repositories atomically. Repositories do
 * not inject the DataSource: they read the EntityManager from TransactionHost.
 */
@Global() // @global-approved: database connection; all repositories depend on the DataSource
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Env, true>) => ({
        ...createDataSourceOptions({
          url: configService.get('DATABASE_URL', { infer: true }),
        }),
        // Migrations are applied by `pnpm db:migrate`, never on boot
        migrationsRun: false,
      }),
    }),
  ],
  providers: [{ provide: UNIT_OF_WORK, useClass: TypeOrmUnitOfWork }],
  exports: [TypeOrmModule, UNIT_OF_WORK],
})
export class DatabaseModule {}
