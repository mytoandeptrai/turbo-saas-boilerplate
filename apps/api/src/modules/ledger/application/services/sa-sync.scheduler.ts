import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { SaSyncService } from '@/modules/ledger/application/services/sa-sync.service'

import type { Env } from '@/app/config/env.schema'
import type { OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common'

/** Runs the SA sync every SA_SYNC_INTERVAL_SECONDS; 0 switches the job off */
@Injectable()
export class SaSyncScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  readonly #logger = new Logger(SaSyncScheduler.name)
  #timer: NodeJS.Timeout | undefined

  constructor(
    private readonly sync: SaSyncService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap(): void {
    // Requests a previous process queued but did not get to
    this.sync.syncRequested().catch(() => undefined)
    const seconds = this.config.get('SA_SYNC_INTERVAL_SECONDS', { infer: true })
    if (seconds <= 0) return
    this.#timer = setInterval(() => {
      this.sync.syncAll().catch((error: unknown) => {
        this.#logger.error(`SA sync failed: ${error instanceof Error ? error.message : 'unknown'}`)
      })
    }, seconds * 1000)
    // The job alone must not keep the process alive
    this.#timer.unref()
    this.#logger.log(`SA sync every ${seconds}s`)
  }

  onApplicationShutdown(): void {
    clearInterval(this.#timer)
  }
}
