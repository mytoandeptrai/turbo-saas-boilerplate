import { Global, Module } from '@nestjs/common'

import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'

import { PrismaUnitOfWork } from './prisma-unit-of-work.js'
import { PrismaService } from './prisma.service.js'

/**
 * Global Prisma database module
 *
 * Provides PrismaService to all feature modules, and the unit of work for
 * use cases that must commit several repositories atomically.
 */
@Global() // @global-approved: database connection; all repositories depend on PrismaService
@Module({
  providers: [PrismaService, { provide: UNIT_OF_WORK, useClass: PrismaUnitOfWork }],
  exports: [PrismaService, UNIT_OF_WORK],
})
export class PrismaModule {}
