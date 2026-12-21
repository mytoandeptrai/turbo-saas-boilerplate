/**
 * Marketplace seed: merchants, providers, datasets, products and 30 days of
 * transaction history so every screen has data on first run.
 */

import { createHash } from 'node:crypto'

import { In, LessThan } from 'typeorm'

import {
  MpApiSource,
  MpBusiness,
  MpBusinessWallet,
  MpCostEntry,
  MpDataset,
  MpMerchant,
  MpMerchantMember,
  MpOrder,
  MpPayout,
  MpProduct,
  MpProvider,
  MpSettings,
  MpSaTransaction,
  MpTransaction,
} from '../src/index'

import type { DataSource, DeepPartial, EntityTarget, ObjectLiteral } from 'typeorm'

/** Phase 1 sells on Base only */
const NETWORK = 'base'
/** Wallets the mock Signet client reports for the business behind `sk_test_signet_data_0001` */
const COMPANY_WALLETS = [
  '0x1111111111111111111111111111111111111111',
  '0x2222222222222222222222222222222222222222',
]
const DAY_MS = 24 * 60 * 60 * 1000
const FEES = { platformFeeBps: 200, signetFeeBps: 50, commissionBps: 1000 }

const hex = (seed: string, length: number) =>
  createHash('sha256').update(seed).digest('hex').slice(0, length)
const address = (seed: string) => `0x${hex(seed, 40)}`
const usdc = (value: number) => BigInt(Math.round(value * 1_000_000))
const bps = (amount: bigint, basisPoints: number) => (amount * BigInt(basisPoints)) / 10_000n

/** Deterministic PRNG so the seeded history is stable between runs */
function mulberry32(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d_2b_79_f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

const SHOPS = [
  {
    slug: 'saigon-coffee',
    name: 'Saigon Coffee Roasters',
    category: 'food',
    description: 'Single-origin Vietnamese coffee, roasted weekly in District 3.',
    products: [
      ['Da Lat Arabica 250g', 9.5, 120],
      ['Buon Ma Thuot Robusta 500g', 11, 80],
      ['Phin Filter Set', 6.9, 200],
    ],
  },
  {
    slug: 'hanoi-ceramics',
    name: 'Bat Trang Ceramics',
    category: 'home',
    description: 'Hand-thrown ceramics from the Bat Trang pottery village.',
    products: [
      ['Celadon Tea Set', 42, 25],
      ['Glazed Ramen Bowl', 14.5, 60],
      ['Lotus Vase', 28, 18],
    ],
  },
  {
    slug: 'mekong-keyboards',
    name: 'Mekong Keyboards',
    category: 'electronics',
    description: 'Mechanical keyboards, switches and keycaps.',
    products: [
      ['MK75 Wireless Keyboard', 89, 40],
      ['Linear Switch Pack (70)', 24, 150],
      ['PBT Keycap Set - Lotus', 39, 0],
    ],
  },
  {
    slug: 'lotus-apparel',
    name: 'Lotus Apparel',
    category: 'fashion',
    description: 'Linen and cotton basics made in Hoi An.',
    products: [
      ['Linen Shirt', 34, 70],
      ['Cotton Tote Bag', 12, 300],
      ['Silk Scarf', 26, 45],
    ],
  },
  {
    slug: 'pho-pantry',
    name: 'Pho Pantry',
    category: 'food',
    description: 'Spice kits and sauces for cooking Vietnamese at home.',
    products: [
      ['Pho Spice Kit', 7.5, 400],
      ['Fish Sauce 40N 500ml', 9, 220],
      ['Chili Crisp', 6.5, 180],
    ],
  },
  {
    slug: 'halong-outdoors',
    name: 'Ha Long Outdoors',
    category: 'sports',
    description: 'Lightweight gear for trekking and kayaking.',
    products: [
      ['Dry Bag 20L', 19, 90],
      ['Trekking Poles (pair)', 48, 35],
      ['Quick-dry Towel', 13, 140],
    ],
  },
  {
    slug: 'danang-desk',
    name: 'Da Nang Desk Co.',
    category: 'home',
    description: 'Bamboo desk accessories for focused work.',
    products: [
      ['Bamboo Monitor Stand', 36, 50],
      ['Desk Mat - Felt', 22, 110],
      ['Cable Organizer', 8, 260],
    ],
  },
  {
    slug: 'hue-books',
    name: 'Hue Book House',
    category: 'books',
    description: 'Independent bookshop: Vietnamese literature in translation.',
    products: [
      ['The Sorrow of War', 15, 60],
      ['Vietnamese Home Cooking', 29, 40],
      ['Notebook - Dot Grid', 9, 500],
    ],
  },
  {
    slug: 'sapa-botanics',
    name: 'Sa Pa Botanics',
    category: 'beauty',
    description: 'Herbal skincare from the northern highlands.',
    products: [
      ['Herbal Bath Soak', 16, 95],
      ['Green Tea Cleanser', 18, 130],
      ['Lemongrass Balm', 7, 310],
    ],
  },
  {
    slug: 'nha-trang-audio',
    name: 'Nha Trang Audio',
    category: 'electronics',
    description: 'Earphones and desktop speakers tuned in-house.',
    products: [
      ['Coral IEM Earphones', 59, 75],
      ['Desktop Speakers', 129, 20],
      ['Braided USB-C Cable', 11, 400],
    ],
  },
] as const

const PROVIDERS = [
  { name: 'DataCo', contractRef: 'CTR-2026-014', shareBps: 0 },
  { name: 'WeatherCo', contractRef: 'CTR-2026-021', shareBps: 9000 },
  { name: 'FXFeed', contractRef: 'CTR-2026-027', shareBps: 8500 },
  { name: 'GeoIP Labs', contractRef: 'CTR-2026-033', shareBps: 8000 },
] as const

interface ApiSeed {
  slug: string
  name: string
  description: string
  category: string
  price: number
  source: 'A' | 'B' | 'C'
  upstreamUrl: string
  provider?: string
  cost?: number
  cacheTtl: number
  credits?: number
  tags?: string[]
  /** The upstream URL has one <NAME> placeholder filled by the caller */
  dynamicExamples?: string[]
  sample: Record<string, unknown>
}

const API_PRODUCTS: ApiSeed[] = [
  {
    slug: 'token-price',
    name: 'Token Spot Price',
    description: 'Latest USD price of a token by its symbol. Call /token-price/{symbol}.',
    category: 'crypto',
    price: 0.002,
    source: 'A',
    upstreamUrl: 'https://data.signet.example/v1/price/<SYMBOL>',
    cacheTtl: 0,
    tags: ['price', 'token', 'defi'],
    dynamicExamples: ['ETH', 'BTC', 'USDC'],
    sample: { symbol: 'ETH', priceUsd: 3412.55, asOf: '2026-12-21T04:00:00Z' },
  },
  {
    slug: 'wallet-score',
    name: 'Wallet Risk Score',
    description: 'Risk score and labels of a wallet address. Call /wallet-score/{address}.',
    category: 'crypto',
    price: 0.03,
    source: 'A',
    upstreamUrl: 'https://data.signet.example/v1/wallets/<ADDRESS>/score',
    cacheTtl: 0,
    tags: ['risk', 'wallet', 'compliance'],
    dynamicExamples: ['0x28c6c06298d514db089934071355e5743bf21d60'],
    sample: { score: 12, level: 'low', labels: ['exchange'] },
  },
  {
    slug: 'flaky-feed',
    name: 'Flaky Feed (always fails)',
    description:
      'Demo product whose upstream always errors: the call answers 503 and is not charged.',
    category: 'demo',
    price: 0.01,
    source: 'A',
    upstreamUrl: 'https://data.signet.example/v1/fail',
    cacheTtl: 0,
    tags: ['demo'],
    sample: {},
  },
  {
    slug: 'whale-top',
    name: 'Top Whale Wallets',
    description: 'Largest on-chain holders per token, refreshed hourly by our own indexer.',
    category: 'crypto',
    price: 0.05,
    source: 'A',
    upstreamUrl: 'internal://indexer/whales/top',
    cost: 0.012,
    cacheTtl: 3600,
    credits: 5,
    sample: {
      token: 'USDC',
      holders: [
        { rank: 1, address: '0x28c6…1d60', balance: '1284000000' },
        { rank: 2, address: '0x47ac…a6d3', balance: '912500000' },
      ],
    },
  },
  {
    slug: 'gas-forecast',
    name: 'Gas Price Forecast',
    description: 'Next-block and 10-minute gas forecasts for Base and Ethereum.',
    category: 'crypto',
    price: 0.01,
    source: 'A',
    upstreamUrl: 'internal://models/gas-forecast',
    cost: 0.002,
    cacheTtl: 15,
    credits: 1,
    sample: { chain: 'base', nextBlockGwei: 0.012, tenMinuteGwei: 0.015, confidence: 0.91 },
  },
  {
    slug: 'token-sentiment',
    name: 'Token Sentiment Score',
    description: 'Social sentiment score computed from our own crawlers and NLP models.',
    category: 'crypto',
    price: 0.08,
    source: 'A',
    upstreamUrl: 'internal://models/sentiment',
    cost: 0.03,
    cacheTtl: 300,
    credits: 8,
    sample: { token: 'ETH', score: 0.64, mentions24h: 18_240, trend: 'rising' },
  },
  {
    slug: 'company-summarizer',
    name: 'Company Filing Summarizer',
    description: 'LLM summary of the latest filing for a listed company.',
    category: 'finance',
    price: 0.25,
    source: 'A',
    upstreamUrl: 'internal://llm/filing-summary',
    cost: 0.09,
    cacheTtl: 86_400,
    credits: 25,
    sample: {
      ticker: 'VNM',
      period: 'Q3 2026',
      summary: 'Revenue up 6.2% YoY; gross margin widened to 41.3%.',
    },
  },
  {
    slug: 'dn-house',
    name: 'Da Nang Housing Prices',
    description: 'Licensed dataset of residential listings and sold prices by ward.',
    category: 'real-estate',
    price: 0.05,
    source: 'B',
    upstreamUrl: 's3://datasets/dataco/dn-house.json',
    provider: 'DataCo',
    cost: 0.004,
    cacheTtl: 86_400,
    credits: 5,
    sample: { ward: 'Hai Chau 1', medianPricePerSqm: 3150, currency: 'USD', listings: 412 },
  },
  {
    slug: 'vn-company-registry',
    name: 'Vietnam Company Registry',
    description: 'Licensed registry extract: legal name, tax code, status, incorporation date.',
    category: 'business',
    price: 0.03,
    source: 'B',
    upstreamUrl: 's3://datasets/dataco/vn-registry.parquet',
    provider: 'DataCo',
    cost: 0.003,
    cacheTtl: 604_800,
    credits: 3,
    sample: { taxCode: '0312345678', legalName: 'Cong Ty TNHH Lotus', status: 'active' },
  },
  {
    slug: 'retail-footfall',
    name: 'Retail Footfall Index',
    description: 'Weekly footfall index for 120 shopping districts in Southeast Asia.',
    category: 'business',
    price: 0.12,
    source: 'B',
    upstreamUrl: 's3://datasets/dataco/footfall.json',
    provider: 'DataCo',
    cost: 0.02,
    cacheTtl: 86_400,
    sample: { district: 'Nguyen Hue', week: '2026-W50', index: 118.4, changePct: 3.1 },
  },
  {
    slug: 'weather',
    name: 'Realtime Weather',
    description: 'Current conditions and 24h forecast, brokered from WeatherCo.',
    category: 'weather',
    price: 0.02,
    source: 'C',
    upstreamUrl: 'https://api.weatherco.example/v1/current',
    provider: 'WeatherCo',
    cacheTtl: 60,
    credits: 2,
    sample: { city: 'Da Nang', tempC: 27.4, humidity: 78, condition: 'Partly cloudy' },
  },
  {
    slug: 'fx-rates',
    name: 'FX Spot Rates',
    description: 'Live foreign-exchange spot rates for 160 currency pairs.',
    category: 'finance',
    price: 0.015,
    source: 'C',
    upstreamUrl: 'https://api.fxfeed.example/v2/spot',
    provider: 'FXFeed',
    cacheTtl: 30,
    credits: 2,
    sample: { base: 'USD', quote: 'VND', rate: 25_410, asOf: '2026-12-21T04:00:00Z' },
  },
  {
    slug: 'ip-geolocation',
    name: 'IP Geolocation',
    description: 'Country, city, ASN and risk flags for an IP address.',
    category: 'network',
    price: 0.005,
    source: 'C',
    upstreamUrl: 'https://api.geoiplabs.example/lookup',
    provider: 'GeoIP Labs',
    cacheTtl: 3600,
    credits: 1,
    sample: { ip: '203.0.113.7', country: 'VN', city: 'Ho Chi Minh City', asn: 'AS45899' },
  },
  {
    slug: 'air-quality',
    name: 'Air Quality Index',
    description: 'PM2.5, PM10 and AQI by city, brokered from WeatherCo.',
    category: 'weather',
    price: 0.02,
    source: 'C',
    upstreamUrl: 'https://api.weatherco.example/v1/aqi',
    provider: 'WeatherCo',
    cacheTtl: 600,
    sample: { city: 'Hanoi', aqi: 142, pm25: 52.1, category: 'Unhealthy for sensitive groups' },
  },
]

const CREDIT_PACKAGES = [
  { slug: 'credits-100', name: 'Starter - 100 credits', price: 0.95, credits: 100 },
  { slug: 'credits-1000', name: 'Growth - 1,000 credits', price: 9, credits: 1000 },
  { slug: 'credits-10000', name: 'Scale - 10,000 credits', price: 80, credits: 10_000 },
]

const slugOf = (value: string) =>
  value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')

export async function seedMarketplace(
  dataSource: DataSource,
  owners: { adminId: string; merchantId: string; userId: string },
) {
  const { manager } = dataSource
  const create = <T extends ObjectLiteral>(entity: EntityTarget<T>, data: DeepPartial<T>) =>
    manager.save(manager.create(entity, data))

  if ((await manager.count(MpBusiness)) > 0) {
    console.log('✅ Marketplace data already exists, skipping')
    return
  }
  console.log('🛒 Seeding marketplace...')
  const random = mulberry32(20_261_221)
  const now = Date.now()

  await manager
    .createQueryBuilder()
    .insert()
    .into(MpSettings)
    .values({ id: 'default', ...FEES })
    .orIgnore()
    .execute()

  const providers = new Map<string, { id: string; shareBps: number }>()
  for (const provider of PROVIDERS) {
    const row = await create(MpProvider, {
      ...provider,
      payoutAddress: address(`provider:${provider.name}`),
    })
    providers.set(provider.name, row)
  }
  const dataCo = providers.get('DataCo')!
  const datasets = await Promise.all(
    [
      ['Da Nang housing listings 2020-2026', 1000, 'approved', 'dn-house.json'],
      ['Vietnam company registry extract', 2500, 'approved', 'vn-registry.parquet'],
      ['SEA retail footfall panel', 4000, 'pending', 'footfall.json'],
    ].map(([name, cost, rightsStatus, file], index) =>
      create(MpDataset, {
        providerId: dataCo.id,
        name: String(name),
        acquisitionCost: usdc(Number(cost)),
        rights: 'Redistribution to API consumers; no bulk export',
        rightsStatus: String(rightsStatus),
        storageRef: `s3://datasets/dataco/${String(file)}`,
        // Distinct timestamps keep the newest-first listing stable
        createdAt: new Date(now - index * 1000),
      }),
    ),
  )

  /** Tenant of a business: one merchant per Signet merchant id */
  const merchantOf = async (signetMerchantId: string, name: string, userId?: string) => {
    const merchant = await create(MpMerchant, { signetMerchantId, name })
    if (userId) await create(MpMerchantMember, { userId, merchantId: merchant.id })
    return merchant
  }

  // The company account. Its business is known but not connected: connecting it
  // with the fake key `sk_test_signet_data_0001` is the first step of the demo.
  const companyMerchant = await merchantOf('mer_signetdata', 'Signet Data', owners.merchantId)
  const company = await create(MpBusiness, {
    ownerId: owners.merchantId,
    signetBusinessId: 'biz_signetdata0001',
    signetMerchantId: 'mer_signetdata',
    merchantId: companyMerchant.id,
    name: 'Signet Data',
    slug: 'signet-data',
    description: 'First-party data APIs sold per call over x402.',
    category: 'data',
    isCompany: true,
    status: 'active',
    smartAccounts: { [NETWORK]: COMPANY_WALLETS[0]! },
  })
  for (const wallet of COMPANY_WALLETS) {
    await create(MpBusinessWallet, { businessId: company.id, network: NETWORK, address: wallet })
  }
  const companyPayTo = COMPANY_WALLETS[0]!
  const merchantIdOf = new Map<string, string>([[company.id, companyMerchant.id]])

  interface Sellable {
    id: string
    businessId: string
    isCompany: boolean
    payTo: string
    price: bigint
    kind: 'api_call' | 'order' | 'credit_topup'
    source: 'A' | 'B' | 'C' | null
    unitCost: bigint
    shareBps: number | null
    providerId: string | null
    weight: number
    name: string
    slug: string
  }
  const sellables: Sellable[] = []

  for (const [index, api] of API_PRODUCTS.entries()) {
    const provider = api.provider ? providers.get(api.provider)! : null
    const product = await create(MpProduct, {
      merchantId: companyMerchant.id,
      businessId: company.id,
      tags: api.tags ?? [api.category],
      dynamic: Boolean(api.dynamicExamples),
      dynamicExamples: api.dynamicExamples ?? [],
      slug: api.slug,
      productType: 'api',
      name: api.name,
      description: api.description,
      category: api.category,
      price: usdc(api.price),
      network: NETWORK,
      payTo: companyPayTo,
      source: api.source,
      credits: api.credits ?? null,
      sample: api.sample,
      createdAt: new Date(now - (40 - index) * DAY_MS),
    })
    await create(MpApiSource, {
      productId: product.id,
      upstreamUrl: api.upstreamUrl,
      providerId: provider?.id ?? null,
      datasetId: api.source === 'B' ? (datasets[index % 2]?.id ?? null) : null,
      unitCost: usdc(api.cost ?? 0),
      cacheTtl: api.cacheTtl,
    })
    sellables.push({
      id: product.id,
      businessId: company.id,
      isCompany: true,
      payTo: companyPayTo,
      price: usdc(api.price),
      kind: 'api_call',
      source: api.source,
      unitCost: usdc(api.cost ?? 0),
      shareBps: provider?.shareBps ?? null,
      providerId: api.source === 'C' ? (provider?.id ?? null) : null,
      weight: 6,
      name: api.name,
      slug: api.slug,
    })
  }

  for (const pack of CREDIT_PACKAGES) {
    const product = await create(MpProduct, {
      merchantId: companyMerchant.id,
      businessId: company.id,
      slug: pack.slug,
      productType: 'prepaid_package',
      name: pack.name,
      description: `Prepaid bundle of ${pack.credits.toLocaleString('en-US')} credits for Signet Data APIs.`,
      category: 'credits',
      price: usdc(pack.price),
      network: NETWORK,
      payTo: companyPayTo,
      credits: pack.credits,
      createdAt: new Date(now - 38 * DAY_MS),
    })
    sellables.push({
      id: product.id,
      businessId: company.id,
      isCompany: true,
      payTo: companyPayTo,
      price: usdc(pack.price),
      kind: 'credit_topup',
      source: null,
      unitCost: 0n,
      shareBps: null,
      providerId: null,
      weight: 1,
      name: pack.name,
      slug: pack.slug,
    })
  }

  for (const [index, shop] of SHOPS.entries()) {
    const payTo = address(`sa:${shop.slug}`)
    const signetMerchantId = `mer_${hex(`m:${shop.slug}`, 12)}`
    const merchant = await merchantOf(signetMerchantId, shop.name)
    const business = await create(MpBusiness, {
      // Other merchants of the marketplace (Phase 2): nobody signs in as them
      ownerId: `seed-owner-${index}`,
      signetBusinessId: `biz_${hex(shop.slug, 16)}`,
      signetMerchantId,
      merchantId: merchant.id,
      name: shop.name,
      slug: shop.slug,
      description: shop.description,
      category: shop.category,
      status: 'active',
      smartAccounts: { [NETWORK]: payTo },
      createdAt: new Date(now - (45 - index) * DAY_MS),
    })
    merchantIdOf.set(business.id, merchant.id)
    await create(MpBusinessWallet, { businessId: business.id, network: NETWORK, address: payTo })
    for (const [name, price, stock] of shop.products) {
      const slug = slugOf(name)
      const product = await create(MpProduct, {
        merchantId: merchant.id,
        businessId: business.id,
        slug,
        productType: 'ecommerce',
        name,
        description: `${name} from ${shop.name}. ${shop.description}`,
        category: shop.category,
        price: usdc(price),
        network: NETWORK,
        payTo,
        stock,
        imageUrl: `https://picsum.photos/seed/${slug}/640/480`,
        createdAt: new Date(now - Math.floor(random() * 35 + 1) * DAY_MS),
      })
      sellables.push({
        id: product.id,
        businessId: business.id,
        isCompany: false,
        payTo,
        price: usdc(price),
        kind: 'order',
        source: null,
        unitCost: 0n,
        shareBps: null,
        providerId: null,
        weight: 1,
        name,
        slug,
      })
    }
  }

  const surfMerchantId = `mer_${hex('m:quy-nhon-surf', 12)}`
  const surfMerchant = await merchantOf(surfMerchantId, 'Quy Nhon Surf Shack', owners.userId)
  await create(MpBusiness, {
    ownerId: owners.userId,
    signetBusinessId: `biz_${hex('quy-nhon-surf', 16)}`,
    signetMerchantId: surfMerchantId,
    merchantId: surfMerchant.id,
    name: 'Quy Nhon Surf Shack',
    slug: 'quy-nhon-surf',
    description: 'Surfboards and rash guards. Waiting for marketplace approval.',
    category: 'sports',
    status: 'pending',
    smartAccounts: { [NETWORK]: address('sa:quy-nhon-surf') },
  })

  // --- 30 days of history ---------------------------------------------------
  const pool = sellables.flatMap((item) => Array.from({ length: item.weight }, () => item))
  const agents = Array.from({ length: 12 }, (_, index) => address(`agent:${index}`))
  const customers = ['Linh Tran', 'Minh Pham', 'An Nguyen', 'Thu Le', 'Khoa Vo', 'Mai Dang']
  const orderStatuses = ['completed', 'completed', 'completed', 'shipped', 'paid_tobeshipped']
  let sequence = 0

  for (let day = 29; day >= 0; day--) {
    const count = 14 + Math.floor(random() * 14) + (29 - day) / 3
    for (let n = 0; n < count; n++) {
      sequence++
      const item = pool[Math.floor(random() * pool.length)]!
      const payer = agents[Math.floor(random() * agents.length)]!
      const createdAt = new Date(now - day * DAY_MS - Math.floor(random() * DAY_MS * 0.9))
      const bizTxId = `seed-${String(sequence).padStart(5, '0')}`
      const txHash = `0x${hex(`tx:${sequence}`, 64)}`

      if (item.kind === 'api_call' && random() < 0.04) {
        await create(MpTransaction, {
          bizTxId,
          idempotencyKey: bizTxId,
          merchantId: merchantIdOf.get(item.businessId)!,
          businessId: item.businessId,
          productId: item.id,
          kind: 'api_call',
          source: item.source,
          payer,
          payTo: item.payTo,
          amount: 0n,
          status: 'not_charged',
          failureReason: 'Upstream data source unavailable',
          createdAt,
        })
        continue
      }

      const quantity = item.kind === 'order' ? 1 + Math.floor(random() * 2) : 1
      const amount = item.price * BigInt(quantity)
      const cacheHit = item.kind === 'api_call' && random() < 0.55
      const signetFee = bps(amount, FEES.signetFeeBps)
      const costs: DeepPartial<MpCostEntry>[] = []
      let revenue = amount

      if (!item.isCompany) {
        revenue = bps(amount, FEES.platformFeeBps)
      } else if (item.source === 'C') {
        const share = bps(amount, item.shareBps ?? 10_000 - FEES.commissionBps)
        revenue = amount - share
        costs.push({
          kind: 'provider_share',
          amount: share,
          providerId: item.providerId,
          createdAt,
        })
      } else if (item.source === 'B' && item.unitCost > 0n) {
        costs.push({ kind: 'acquisition', amount: item.unitCost, providerId: null, createdAt })
      } else if (item.source === 'A' && item.unitCost > 0n && !cacheHit) {
        costs.push({ kind: 'production', amount: item.unitCost, providerId: null, createdAt })
      }

      let orderId: string | null = null
      if (item.kind === 'order') {
        const customer = customers[Math.floor(random() * customers.length)]!
        const order = await create(MpOrder, {
          orderNo: `ORD-${hex(`order:${sequence}`, 12).toUpperCase()}`,
          businessId: item.businessId,
          payer,
          customerName: customer,
          customerEmail: `${slugOf(customer)}@example.com`,
          shippingAddress: `${12 + (sequence % 80)} Le Loi, District 1, Ho Chi Minh City`,
          status: day > 6 ? 'completed' : orderStatuses[Math.floor(random() * 5)]!,
          items: [
            {
              productId: item.id,
              slug: item.slug,
              name: item.name,
              quantity,
              unitPrice: item.price.toString(),
            },
          ],
          total: amount,
          txHash,
          createdAt,
          updatedAt: createdAt,
        })
        orderId = order.id
      }

      // Seeded SA sync: the company's payments are on chain, except a few left to show as missing
      const onChain = item.isCompany && sequence % 23 !== 0
      const transaction = await create(MpTransaction, {
        reconcileStatus: onChain ? 'matched' : item.isCompany ? 'missing_onchain' : null,
        bizTxId,
        idempotencyKey: bizTxId,
        merchantId: merchantIdOf.get(item.businessId)!,
        businessId: item.businessId,
        productId: item.id,
        orderId,
        kind: item.kind,
        source: item.source,
        payer,
        payTo: item.payTo,
        amount,
        revenue,
        signetFee,
        status: 'settled',
        cacheHit,
        txHash,
        createdAt,
      })
      if (onChain) {
        await create(MpSaTransaction, {
          businessId: item.businessId,
          saAddress: item.payTo,
          txHash,
          logIndex: 0,
          fromAddress: payer,
          amount,
          asset: 'USDC',
          blockNumber: BigInt(20_000_000 + sequence),
          blockTimestamp: createdAt,
          matchedTransactionId: transaction.id,
        })
      }
      if (costs.length > 0) {
        for (const cost of costs) cost.transactionId = transaction.id
        await manager.insert(MpCostEntry, costs)
      }
    }
  }

  // Money that reached a company wallet without a marketplace sale
  await create(MpSaTransaction, {
    businessId: company.id,
    saAddress: COMPANY_WALLETS[0]!,
    txHash: `0x${hex('tx:unknown-incoming', 64)}`,
    logIndex: 0,
    fromAddress: address('agent:outside'),
    amount: 2_500_000n,
    asset: 'USDC',
    blockNumber: 19_999_999n,
    blockTimestamp: new Date(now - 2 * DAY_MS),
    matchedTransactionId: null,
  })

  // One historic payout: provider shares older than two weeks are already paid
  const cutoff = new Date(now - 14 * DAY_MS)
  for (const provider of providers.values()) {
    const entries = await manager.find(MpCostEntry, {
      where: { kind: 'provider_share', providerId: provider.id, createdAt: LessThan(cutoff) },
      order: { createdAt: 'ASC' },
    })
    if (entries.length === 0) continue
    const payout = await create(MpPayout, {
      providerId: provider.id,
      periodStart: entries[0]!.createdAt,
      periodEnd: entries.at(-1)!.createdAt,
      amount: entries.reduce((sum, entry) => sum + entry.amount, 0n),
      entryCount: entries.length,
      txHash: `0x${hex(`payout:${provider.id}`, 64)}`,
      createdAt: cutoff,
    })
    await manager.update(
      MpCostEntry,
      { id: In(entries.map((entry) => entry.id)) },
      { payoutId: payout.id },
    )
  }

  console.log(`✅ Marketplace seeded: ${SHOPS.length + 2} businesses, ${sellables.length} products`)
}
