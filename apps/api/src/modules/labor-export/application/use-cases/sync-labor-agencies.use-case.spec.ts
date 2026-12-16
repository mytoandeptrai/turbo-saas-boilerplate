import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AGENCY_REGISTRY_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'
import { SyncLaborAgenciesUseCase } from '@/modules/labor-export/application/use-cases/sync-labor-agencies.use-case'

import type { AgencyRegistryReader } from '@/modules/labor-export/application/ports/agency-registry.port'
import type { LaborAgencyRepository } from '@/modules/labor-export/application/ports/labor-repositories.port'

const SOURCE = AGENCY_REGISTRY_SOURCES[0]!

describe('syncLaborAgenciesUseCase', () => {
  let reader: { read: ReturnType<typeof vi.fn> }
  let repository: { upsertMany: ReturnType<typeof vi.fn> }
  let useCase: SyncLaborAgenciesUseCase

  beforeEach(() => {
    reader = { read: vi.fn() }
    repository = { upsertMany: vi.fn((entries: unknown[]) => Promise.resolve(entries.length)) }
    useCase = new SyncLaborAgenciesUseCase(
      reader as unknown as AgencyRegistryReader,
      repository as unknown as LaborAgencyRepository,
    )
  })

  it('stores the entries of a registry list', async () => {
    reader.read.mockResolvedValue([
      { registryNumber: 'VNM000004' },
      { registryNumber: 'VNM000005' },
    ])

    await expect(useCase.execute(SOURCE.url)).resolves.toEqual({
      status: 'SUCCESS',
      recordsIngested: 2,
      errorDetails: null,
    })
    expect(reader.read).toHaveBeenCalledWith(SOURCE)
  })

  it('fails without touching stored entries when the file yields nothing', async () => {
    reader.read.mockResolvedValue([])

    const result = await useCase.execute(SOURCE.url)

    expect(result.status).toBe('FAILED')
    expect(repository.upsertMany).not.toHaveBeenCalled()
  })

  it('reports a download failure instead of throwing', async () => {
    reader.read.mockRejectedValue(new Error('HTTP 503'))

    await expect(useCase.execute(SOURCE.url)).resolves.toMatchObject({
      status: 'FAILED',
      errorDetails: 'HTTP 503',
    })
  })

  it('lists one URL per registry file', () => {
    expect(useCase.listUrls()).toEqual(AGENCY_REGISTRY_SOURCES.map((source) => source.url))
  })
})
