import { createMock } from '@golevelup/ts-vitest'
import { ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it } from 'vitest'

import { ScheduledCrawlService } from '@/modules/crawlers/presentation/schedulers/scheduled-crawl.service'

import type { Env } from '@/app/config/env.schema'
import type { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'
import type { ConfigService } from '@nestjs/config'

describe('scheduled crawl service', () => {
  let triggerCrawl: ReturnType<typeof createMock<TriggerCrawlUseCase>>
  let enabled: boolean
  let service: ScheduledCrawlService

  beforeEach(() => {
    triggerCrawl = createMock<TriggerCrawlUseCase>()
    triggerCrawl.execute.mockResolvedValue({ crawlerLogId: 'run-1' })
    enabled = true
    const config = { get: () => enabled } as unknown as ConfigService<Env, true>
    service = new ScheduledCrawlService(triggerCrawl, config)
  })

  it('starts a crawl of every feed', async () => {
    await service.crawlEverything()
    expect(triggerCrawl.execute).toHaveBeenCalledWith({ source: 'ALL' })
  })

  it('does nothing unless the schedule is enabled', async () => {
    enabled = false
    await service.crawlEverything()
    expect(triggerCrawl.execute).not.toHaveBeenCalled()
  })

  it('skips the run when a crawl is already in progress', async () => {
    triggerCrawl.execute.mockRejectedValue(new ConflictException())
    await expect(service.crawlEverything()).resolves.toBeUndefined()
  })
})
