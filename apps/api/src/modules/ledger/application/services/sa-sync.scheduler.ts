import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SchedulerRegistry } from '@nestjs/schedule'

import { SaSyncService } from '@/modules/ledger/application/services/sa-sync.service'

import type { Env } from '@/app/config/env.schema'
import type { OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common'

const JOB_NAME = 'sa-sync'

/** Runs the SA sync every SA_SYNC_INTERVAL_SECONDS; 0 switches the job off */
@Injectable()
export class SaSyncScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  readonly #logger = new Logger(SaSyncScheduler.name)

  constructor(
    private readonly sync: SaSyncService,
    private readonly config: ConfigService<Env, true>,
    private readonly registry: SchedulerRegistry,
  ) {}

  onApplicationBootstrap(): void {
    const seconds = this.config.get('SA_SYNC_INTERVAL_SECONDS', { infer: true })
    if (seconds <= 0) return
    const timer = setInterval(() => {
      this.sync.syncAll().catch((error: unknown) => {
        this.#logger.error(`SA sync failed: ${error instanceof Error ? error.message : 'unknown'}`)
      })
    }, seconds * 1000)
    this.registry.addInterval(JOB_NAME, timer)
    this.#logger.log(`SA sync every ${seconds}s`)
  }

  onApplicationShutdown(): void {
    if (this.registry.doesExist('interval', JOB_NAME)) this.registry.deleteInterval(JOB_NAME)
  }
}
