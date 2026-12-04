import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { PrismaService } from '@/app/database/prisma.service'

import { createTestApp } from './helpers/create-app.js'
import { createRequest } from './helpers/create-request.js'

import type { INestApplication } from '@nestjs/common'

interface ScholarshipResponse {
  slug: string
  matchCategory: string | null
  matchReasons: { criterion: string; status: string; required: number | null; actual: number }[]
  eligibility: { maxAge: number | null; minWorkExpYears: number | null }
  guide?: { origin: string; steps: unknown[] } | null
}

interface ListResponse {
  data: ScholarshipResponse[]
  total: number
}

const base = () => ({
  countryCode: 'DE',
  fundingType: 'FULL_RIDE' as const,
  currency: 'EUR',
  degreeLevels: ['MASTER' as const],
  sourceHash: 'a'.repeat(64),
  lastCrawledAt: new Date(),
})

const slugs = (list: ListResponse) => list.data.map((item) => item.slug).toSorted()

describe('study abroad directory E2E Tests', () => {
  let app: INestApplication
  let prisma: PrismaService
  let prefix: string
  let strictSlug: string
  let openSlug: string
  let visaId: string

  beforeAll(async () => {
    app = await createTestApp()
    prisma = app.get(PrismaService)
    prefix = globalThis.e2ePrefix ?? `e2e-${Date.now()}`
    strictSlug = `${prefix}-strict`
    openSlug = `${prefix}-open`

    await prisma.scholarship.createMany({
      data: [
        {
          ...base(),
          slug: strictSlug,
          title: `${prefix} Strict Government Award`,
          provider: 'GOVERNMENT',
          fieldsOfStudy: ['IT'],
          minGpa: 3.2,
          gpaScale: 4,
          minIelts: 6.5,
          minToefl: 80,
          minWorkExpYears: 2,
          valuesWorkExperience: true,
          maxAge: 35,
          sourceUrl: `https://example.org/${strictSlug}`,
        },
        {
          ...base(),
          slug: openSlug,
          title: `${prefix} Open University Award`,
          provider: 'UNIVERSITY',
          sourceUrl: `https://example.org/${openSlug}`,
        },
      ],
    })
    const visa = await prisma.visaPathway.create({
      data: {
        country: 'DE',
        visaSubclass: `${prefix} Job Seeker`,
        category: 'JOB_SEEKER',
        financialProofMinVnd: 0,
        status: 'OPEN',
        officialUrl: 'https://example.org/visa',
        summaryMd: 'A summary.',
        rawMetadata: { processingSteps: ['Book an appointment'] },
      },
    })
    visaId = visa.id
  })

  afterAll(async () => {
    await prisma.scholarship.deleteMany({ where: { slug: { startsWith: prefix } } })
    await prisma.visaPathway.deleteMany({ where: { id: visaId } })
    await app.close()
  })

  const search = async (query: Record<string, string | number | boolean | string[]>) => {
    const res = await createRequest(app)
      .get('/api/scholarships')
      .query({ q: prefix, ...query })
      .expect(200)
    return res.body as ListResponse
  }

  describe('scholarship search', () => {
    it('is open to visitors and searches by text', async () => {
      const list = await search({})
      expect(list.total).toBe(2)
      expect(slugs(list)).toEqual([openSlug, strictSlug])
    })

    it('keeps scholarships open to every field under a field filter', async () => {
      expect(slugs(await search({ fieldsOfStudy: ['IT'] }))).toEqual([openSlug, strictSlug])
      expect(slugs(await search({ fieldsOfStudy: ['LAW'] }))).toEqual([openSlug])
    })

    it('explains how a profile compares with each stated requirement', async () => {
      const list = await search({ gpa: 3.5, gpaScale: 4, toefl: 90, workExpYears: 1, age: 30 })
      const strict = list.data.find((item) => item.slug === strictSlug)!
      const open = list.data.find((item) => item.slug === openSlug)!

      expect(strict.matchCategory).toBe('REACH')
      expect(strict.matchReasons).toEqual([
        { criterion: 'GPA', status: 'MET', required: 3.2, actual: 3.5 },
        { criterion: 'TOEFL', status: 'MET', required: 80, actual: 90 },
        { criterion: 'WORK_EXPERIENCE', status: 'MISSING', required: 2, actual: 1 },
        { criterion: 'AGE', status: 'MET', required: 35, actual: 30 },
      ])
      expect(open.matchCategory).toBeNull()
      expect(open.matchReasons).toEqual([])
    })

    it('hides scholarships the profile does not qualify for when asked', async () => {
      expect(slugs(await search({ eligibleOnly: true, workExpYears: 3, age: 35 }))).toEqual([
        openSlug,
        strictSlug,
      ])
      expect(slugs(await search({ eligibleOnly: true, workExpYears: 1 }))).toEqual([openSlug])
      expect(slugs(await search({ eligibleOnly: true, age: 36 }))).toEqual([openSlug])
    })

    it('rejects an out-of-range profile value', async () => {
      await createRequest(app).get('/api/scholarships').query({ ielts: 12 }).expect(422)
      await createRequest(app).get('/api/scholarships').query({ age: 5 }).expect(422)
    })
  })

  describe('scholarship detail', () => {
    it('returns the age limit and a general guide for a university award', async () => {
      const res = await createRequest(app).get(`/api/scholarships/${openSlug}`).expect(200)
      const body = res.body as ScholarshipResponse
      expect(body.eligibility.maxAge).toBeNull()
      expect(body.guide?.origin).toBe('GENERAL')
      expect(body.guide?.steps.length).toBeGreaterThan(0)
    })

    it('has no guide for a government award nobody wrote one for', async () => {
      const res = await createRequest(app).get(`/api/scholarships/${strictSlug}`).expect(200)
      const body = res.body as ScholarshipResponse
      expect(body.eligibility.maxAge).toBe(35)
      expect(body.guide ?? null).toBeNull()
    })

    it('answers 404 for an unknown slug', async () => {
      await createRequest(app).get(`/api/scholarships/${prefix}-missing`).expect(404)
    })
  })

  describe('visa pathways', () => {
    it('serves a pathway with its steps to visitors', async () => {
      const res = await createRequest(app).get(`/api/v1/visa-pathways/${visaId}`).expect(200)
      const body = res.body as { country: string; processingSteps: string[] }
      expect(body.country).toBe('DE')
      expect(body.processingSteps).toEqual(['Book an appointment'])
    })
  })

  describe('crawling', () => {
    it('is closed to visitors', async () => {
      await createRequest(app)
        .post('/api/scholarships/ingest')
        .send({ source: 'SEEDS' })
        .expect(401)
      await createRequest(app).post('/api/v1/visa-pathways/ingest').send({}).expect(401)
      await createRequest(app).post('/api/v1/crawlers/trigger').send({ source: 'ALL' }).expect(401)
    })
  })
})
