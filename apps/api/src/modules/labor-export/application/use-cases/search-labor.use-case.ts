import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import {
  LABOR_AGENCY_REPOSITORY,
  LABOR_JOB_ORDER_REPOSITORY,
  LABOR_PROGRAM_REPOSITORY,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import { AgencyCheck, LaborSourceType } from '@/modules/labor-export/domain/enums/labor.enums'
import { matchAgency } from '@/modules/labor-export/domain/services/agency-name-matcher'
import { isJobOrderExpired } from '@/modules/labor-export/domain/services/job-order-expiry'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type {
  LaborAgencyFilter,
  LaborAgencyRepository,
  LaborJobOrderFilter,
  LaborJobOrderRepository,
  LaborProgramFilter,
  LaborProgramRepository,
  Page,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { LaborAgency } from '@/modules/labor-export/domain/models/labor-agency'
import type { LaborJobOrder } from '@/modules/labor-export/domain/models/labor-job-order'
import type { LaborProgram } from '@/modules/labor-export/domain/models/labor-program'
import type { AgencyMatch } from '@/modules/labor-export/domain/services/agency-name-matcher'

export interface JobOrderItem {
  order: LaborJobOrder
  expired: boolean
  agency: AgencyMatch
}

export interface SearchJobOrdersInput extends LaborJobOrderFilter, Page {
  /** Orders past their deadline are left out unless asked for */
  includeExpired?: boolean
}

/** Public, read-only lookups over programmes, job orders and the agency registries. */
@Injectable()
export class SearchLaborUseCase {
  constructor(
    @Inject(LABOR_PROGRAM_REPOSITORY) private readonly programs: LaborProgramRepository,
    @Inject(LABOR_JOB_ORDER_REPOSITORY) private readonly jobOrders: LaborJobOrderRepository,
    @Inject(LABOR_AGENCY_REPOSITORY) private readonly agencies: LaborAgencyRepository,
  ) {}

  findPrograms(filter: LaborProgramFilter): Promise<LaborProgram[]> {
    return this.programs.findAll(filter)
  }

  async findProgram(slug: string): Promise<LaborProgram> {
    const program = await this.programs.findBySlug(slug)
    if (!program) {
      throw new NotFoundException({
        code: ErrorCode.LABOR_PROGRAM_NOT_FOUND,
        message: `Labor programme ${slug} not found`,
      })
    }
    return program
  }

  /** The catalogue is a few hundred rows, so expiry is judged in the domain rather than in SQL. */
  async findJobOrders(
    input: SearchJobOrdersInput,
    now: Date = new Date(),
  ): Promise<{ data: JobOrderItem[]; total: number }> {
    const orders = await this.jobOrders.findAll(input)
    const visible = orders
      .map((order) => ({ order, expired: isJobOrderExpired(order, now) }))
      .filter(({ expired }) => input.includeExpired || !expired)

    const start = (input.page - 1) * input.pageSize
    const page = visible.slice(start, start + input.pageSize)
    const registries = await this.#registriesFor(page.map(({ order }) => order))
    return {
      data: page.map(({ order, expired }) => ({
        order,
        expired,
        agency: this.#check(order, registries),
      })),
      total: visible.length,
    }
  }

  async findJobOrder(id: string, now: Date = new Date()): Promise<JobOrderItem> {
    const order = await this.jobOrders.findById(id)
    if (!order) {
      throw new NotFoundException({
        code: ErrorCode.LABOR_JOB_ORDER_NOT_FOUND,
        message: `Job order ${id} not found`,
      })
    }
    return {
      order,
      expired: isJobOrderExpired(order, now),
      agency: this.#check(order, await this.#registriesFor([order])),
    }
  }

  findAgencies(
    filter: LaborAgencyFilter,
    page: Page,
  ): Promise<{ data: LaborAgency[]; total: number; lastVerifiedAt: Date | null }> {
    return this.agencies.findPaginated(filter, page)
  }

  async #registriesFor(orders: LaborJobOrder[]): Promise<Map<string, LaborAgency[]>> {
    const countries = new Set(
      orders
        .filter((order) => order.sourceType === LaborSourceType.THIRD_PARTY)
        .map((order) => order.country),
    )
    const registries = new Map<string, LaborAgency[]>()
    for (const country of countries) {
      registries.set(country, await this.agencies.findByCountry(country))
    }
    return registries
  }

  #check(order: LaborJobOrder, registries: Map<string, LaborAgency[]>): AgencyMatch {
    if (order.sourceType === LaborSourceType.OFFICIAL) {
      return { check: AgencyCheck.STATE_BODY, agency: null }
    }
    return matchAgency(order.agencyName, registries.get(order.country) ?? [])
  }
}
