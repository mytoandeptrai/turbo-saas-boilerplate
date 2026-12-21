import { randomUUID } from 'node:crypto'

import { DataSource } from 'typeorm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { MOCK_SIGNET_BUSINESSES } from '@/modules/payment/infrastructure/adapters/mock-signet-client'
import { LEDGER_PORT } from '@/shared-kernel/application/ports/ledger.port'

import { createTestApp } from './helpers/create-app.js'
import { registerAndLogin } from './helpers/create-authenticated-request.js'
import { createRequest } from './helpers/create-request.js'

import type { LedgerPort } from '@/shared-kernel/application/ports/ledger.port'
import type { INestApplication } from '@nestjs/common'

const HEADER =
  'product_id,name,description,category,tags,product_type,http_method,price,pay_to,upstream_url,upstream_auth_header,upstream_auth_value,dynamic,dynamic_examples,active'
const SECRET = 'upstream-secret-value'

const auth = (value: string) => ({ Authorization: `Bearer ${value}` })

describe('marketplace phase 1 (E2E)', () => {
  let app: INestApplication
  let token: string
  let otherToken: string
  let businessId: string

  // Unique per run: Signet ids and product ids are global
  const run = randomUUID().slice(0, 8)
  const wallet = `0x${run.padEnd(40, 'a')}`
  const keys = {
    data: `sk_e2e_data_${run}`,
    labs: `sk_e2e_labs_${run}`,
    other: `sk_e2e_other_${run}`,
  }
  const id = (name: string) => `${name}-${run}`

  const csv = (...rows: string[]) => [HEADER, ...rows].join('\n')
  const row = (slug: string, overrides: Partial<Record<string, string>> = {}) => {
    const cells: Record<string, string> = {
      product_id: slug,
      name: `Product ${slug}`,
      description: 'A data API',
      category: 'crypto',
      tags: 'e2e',
      product_type: 'api',
      http_method: 'GET',
      price: '0.05',
      pay_to: wallet,
      upstream_url: 'https://data.acme-upstream.com/v1/items',
      upstream_auth_header: '',
      upstream_auth_value: '',
      dynamic: 'no',
      dynamic_examples: '',
      active: 'true',
      ...overrides,
    }
    return HEADER.split(',')
      .map((column) => cells[column])
      .join(',')
  }
  const upload = (file: string, as = token) =>
    createRequest(app)
      .post('/api/marketplace/seller/products/upload')
      .set(auth(as))
      .send({ csv: file })
  const sign = async (slug: string, simulate?: string) => {
    const res = await createRequest(app)
      .post('/api/marketplace/agent/sign')
      .set(auth(token))
      .send({ slug, scheme: 'exact', simulate })
      .expect(200)
    return (res.body as { header: string }).header
  }
  const revenue = async () => {
    const res = await createRequest(app)
      .get(`/api/marketplace/seller/businesses/${businessId}/revenue`)
      .set(auth(token))
      .expect(200)
    return res.body as { revenue: string; settled: number }
  }

  async function merchantFor(email: string): Promise<string> {
    const accessToken = await registerAndLogin(app, email, 'Password123', 'merchant')
    const claims = JSON.parse(
      Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString('utf8'),
    ) as { sub: string }
    const dataSource = app.get(DataSource)
    const [merchant] = await dataSource.query<{ id: string }[]>(
      `INSERT INTO mp_merchants (name) VALUES ($1) RETURNING id`,
      [email],
    )
    await dataSource.query(
      `INSERT INTO mp_merchant_members (user_id, merchant_id) VALUES ($1, $2)`,
      [claims.sub, merchant!.id],
    )
    return accessToken
  }

  beforeAll(async () => {
    MOCK_SIGNET_BUSINESSES[keys.data] = {
      merchantId: `mer_${run}`,
      businessId: `biz_data_${run}`,
      businessName: `Data ${run}`,
      wallets: [{ network: 'base', address: wallet }],
    }
    MOCK_SIGNET_BUSINESSES[keys.labs] = {
      merchantId: `mer_${run}`,
      businessId: `biz_labs_${run}`,
      businessName: `Labs ${run}`,
      wallets: [{ network: 'base', address: wallet }],
    }
    MOCK_SIGNET_BUSINESSES[keys.other] = {
      merchantId: `mer_other_${run}`,
      businessId: `biz_other_${run}`,
      businessName: `Other ${run}`,
      wallets: [{ network: 'base', address: wallet }],
    }
    app = await createTestApp()
    token = await merchantFor(`${globalThis.e2ePrefix}-p1-a@example.com`)
    otherToken = await merchantFor(`${globalThis.e2ePrefix}-p1-b@example.com`)
  })

  afterAll(async () => {
    for (const key of Object.values(keys)) delete MOCK_SIGNET_BUSINESSES[key]
    await app.close()
  })

  describe('signet connection', () => {
    const connect = (apiKey: string, as = token) =>
      createRequest(app).post('/api/marketplace/seller/signet').set(auth(as)).send({ apiKey })

    it('rejects an unknown key', async () => {
      await connect('sk_not_a_real_key').expect(422)
    })

    it('connects a business and returns only the last 4 characters of the key', async () => {
      const res = await connect(keys.data).expect(200)
      const { business } = res.body as {
        business: { id: string; apiKeyLast4: string; signetBusinessId: string }
      }
      expect(business.signetBusinessId).toBe(`biz_data_${run}`)
      expect(business.apiKeyLast4).toBe(keys.data.slice(-4))
      expect(JSON.stringify(res.body)).not.toContain(keys.data)
      businessId = business.id
    })

    it('rejects a key of another Signet merchant', async () => {
      const res = await connect(keys.other).expect(409)
      expect((res.body as { detail: string }).detail).toBe('API key belongs to another merchant')
    })

    it('rejects a key whose Signet merchant is bound to another account', async () => {
      const res = await connect(keys.labs, otherToken).expect(409)
      expect((res.body as { detail: string }).detail).toBe('API key belongs to another merchant')
    })

    it('requires a disconnect before switching business', async () => {
      await connect(keys.labs).expect(409)
      await createRequest(app).delete('/api/marketplace/seller/signet').set(auth(token)).expect(200)
      await connect(keys.labs).expect(200)
      await createRequest(app).delete('/api/marketplace/seller/signet').set(auth(token)).expect(200)
      const res = await connect(keys.data).expect(200)
      expect((res.body as { business: { id: string } }).business.id).toBe(businessId)
    })
  })

  describe('csv upload', () => {
    it('reports invalid rows with their row number and keeps the valid ones', async () => {
      const res = await upload(
        csv(
          row(id('whale')),
          row(id('price'), {
            upstream_url: 'https://data.acme-upstream.com/v1/price/<SYMBOL>',
            upstream_auth_header: 'X-Api-Key',
            upstream_auth_value: SECRET,
            dynamic: 'yes',
            dynamic_examples: 'BTC;ETH',
          }),
          row(id('fail'), { upstream_url: 'https://data.acme-upstream.com/fail' }),
          row(id('draft'), { active: 'false' }),
          row('Bad_ID'),
          row(id('post'), { http_method: 'POST' }),
          row(id('precise'), { price: '0.0000001' }),
          row(id('wallet'), { pay_to: '0x9999999999999999999999999999999999999999' }),
          row(id('http'), { upstream_url: 'http://data.acme-upstream.com/v1' }),
          row(id('local'), { upstream_url: 'https://127.0.0.1/v1' }),
          row(id('private'), { upstream_url: 'https://10.0.0.8/v1' }),
          row(id('auth'), { upstream_auth_header: 'X-Api-Key' }),
          row(id('dynamic'), { dynamic: 'yes' }),
          row(id('whale')),
          '',
          `${row(id('uneven'))},extra`,
        ),
      ).expect(200)
      const body = res.body as { accepted: number; errors: { row: number; message: string }[] }
      expect(body.accepted).toBe(4)
      expect(body.errors.map((error) => error.row)).toEqual([
        6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17,
      ])
    })

    it('keeps the catalog when no row is valid', async () => {
      const res = await upload(csv(row('Bad_ID'))).expect(200)
      expect((res.body as { accepted: number }).accepted).toBe(0)
      const list = await createRequest(app)
        .get('/api/marketplace/seller/products')
        .set(auth(token))
        .expect(200)
      expect((list.body as { total: number }).total).toBe(4)
    })

    it('rejects a product id owned by another merchant', async () => {
      await createRequest(app)
        .post('/api/marketplace/seller/signet')
        .set(auth(otherToken))
        .send({ apiKey: keys.other })
        .expect(200)
      const res = await upload(csv(row(id('whale'))), otherToken).expect(200)
      const body = res.body as { accepted: number; errors: { row: number }[] }
      expect(body.accepted).toBe(0)
      expect(body.errors).toHaveLength(1)
    })

    it('never returns the upstream credential', async () => {
      const list = await createRequest(app)
        .get('/api/marketplace/seller/products')
        .set(auth(token))
        .expect(200)
      expect(JSON.stringify(list.body)).not.toContain(SECRET)
    })
  })

  describe('discovery', () => {
    it('lists active products without upstream details', async () => {
      const res = await createRequest(app).get(`/api/discovery?q=${run}`).expect(200)
      const text = JSON.stringify(res.body)
      expect(text).toContain(`/api/x402/${id('whale')}`)
      expect(text).not.toContain(id('draft'))
      expect(text).not.toContain(SECRET)
      expect(text).not.toContain('acme-upstream')
      expect(text).not.toContain('X-Api-Key')
    })
  })

  describe('x402 gateway', () => {
    const call = (path: string) => createRequest(app).get(`/api/x402/${path}`)

    it('answers 402 with the Base USDC terms when unpaid', async () => {
      const res = await call(id('whale')).expect(402)
      const [terms] = (res.body as { accepts: Record<string, string>[] }).accepts
      expect(terms).toMatchObject({
        scheme: 'exact',
        network: 'base',
        asset: 'USDC',
        maxAmountRequired: '50000',
        payTo: wallet,
      })
    })

    it('hides an inactive product', async () => {
      await call(id('draft')).expect(404)
    })

    it('verifies, fetches, settles once and replays the same answer', async () => {
      const before = await revenue()
      const payment = await sign(id('whale'))
      const key = randomUUID()
      const paid = await call(id('whale'))
        .set('X-PAYMENT', payment)
        .set('Idempotency-Key', key)
        .expect(200)
      expect(paid.headers['x-payment-response']).toBeDefined()

      const replay = await call(id('whale'))
        .set('X-PAYMENT', payment)
        .set('Idempotency-Key', key)
        .expect(200)
      expect(replay.headers['idempotent-replayed']).toBe('true')
      expect(replay.body).toEqual(paid.body)

      const after = await revenue()
      expect(after.settled).toBe(before.settled + 1)
      expect(BigInt(after.revenue) - BigInt(before.revenue)).toBe(50_000n)
    })

    it('never settles the same payment twice, whatever idempotency key carries it', async () => {
      const payment = await sign(id('whale'))
      const paid = await call(id('whale')).set('X-PAYMENT', payment).expect(200)
      const before = await revenue()
      const res = await call(id('whale'))
        .set('X-PAYMENT', payment)
        .set('Idempotency-Key', randomUUID())
        .expect(200)
      expect(res.headers['idempotent-replayed']).toBe('true')
      expect(res.body).toEqual(paid.body)
      expect(await revenue()).toEqual(before)
    })

    it('serves a dynamic product by path value', async () => {
      const payment = await sign(id('price'))
      await call(`${id('price')}/BTC`)
        .set('X-PAYMENT', payment)
        .expect(200)
    })

    it('answers 503 and does not settle when the upstream fails', async () => {
      const before = await revenue()
      const payment = await sign(id('fail'))
      await call(id('fail')).set('X-PAYMENT', payment).expect(503)
      expect(await revenue()).toEqual(before)
    })

    it('answers 402 when Signet rejects the payment', async () => {
      const payment = await sign(id('whale'), 'verify_failure')
      await call(id('whale')).set('X-PAYMENT', payment).expect(402)
    })

    it('does not record revenue when settlement fails', async () => {
      const before = await revenue()
      const payment = await sign(id('whale'), 'settle_failure')
      const res = await call(id('whale')).set('X-PAYMENT', payment)
      expect(res.status).not.toBe(200)
      expect(await revenue()).toEqual(before)
    })
  })

  describe('tenant isolation and history', () => {
    it('hides a business from another merchant', async () => {
      for (const path of ['revenue', 'transactions', 'products']) {
        const res = await createRequest(app)
          .get(`/api/marketplace/seller/businesses/${businessId}/${path}`)
          .set(auth(otherToken))
        expect([403, 404]).toContain(res.status)
      }
    })

    it('keeps transactions and their product name after the product is replaced away', async () => {
      const before = await revenue()
      await upload(csv(row(id('fresh')))).expect(200)
      await createRequest(app)
        .get(`/api/x402/${id('whale')}`)
        .expect(404)

      expect(await revenue()).toEqual(before)
      const res = await createRequest(app)
        .get(`/api/marketplace/seller/businesses/${businessId}/transactions?q=${id('whale')}`)
        .set(auth(token))
        .expect(200)
      const { data } = res.body as { data: { productName: string }[] }
      expect(data.length).toBeGreaterThan(0)
      expect(data.every((item) => item.productName === `Product ${id('whale')}`)).toBe(true)
    })

    it('records a sale whose product was removed while it was being paid for', async () => {
      const bizTxId = `race-${randomUUID()}`
      await app.get<LedgerPort>(LEDGER_PORT).recordSale({
        bizTxId,
        idempotencyKey: bizTxId,
        businessId,
        productId: randomUUID(),
        productName: 'Removed mid-sale',
        kind: 'api_call',
        source: 'A',
        payer: '0x1111111111111111111111111111111111111111',
        payTo: '0x2222222222222222222222222222222222222222',
        orderId: null,
        soldByOperator: false,
        price: 50_000n,
        creditsUsed: 0,
        cacheHit: false,
        txHash: '0xrace',
      })
      const rows = await app
        .get(DataSource)
        .query<{ product_id: string | null; product_name: string }[]>(
          `SELECT product_id, product_name FROM mp_transactions WHERE biz_tx_id = $1`,
          [bizTxId],
        )
      expect(rows).toEqual([{ product_id: null, product_name: 'Removed mid-sale' }])
    })
  })
})
