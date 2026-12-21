import type { Schemas } from '@/lib/api'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

export const dynamic = 'force-dynamic'

const usdc = (baseUnits: string) => (Number(baseUnits) / 1_000_000).toString()

/** Plain-text entry point for agents: how to pay and every data API with its price */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin
  const response = await fetch(
    `${API_URL}/api/marketplace/products?productType=api&sort=popular&pageSize=100`,
    { cache: 'no-store' },
  )
  if (!response.ok) return new Response('Catalog unavailable', { status: 502 })
  const { data } = (await response.json()) as {
    data: Schemas['CatalogProductDto'][]
  }

  const lines = [
    '# Agent Data Marketplace',
    '',
    '> Paid data APIs for AI agents. No API keys: each call is paid with x402 in USDC or prepaid credits.',
    '',
    '## How to buy',
    '',
    `1. Discover: GET ${API_URL}/api/marketplace/products?productType=api (filters: q, category, source, sort)`,
    `2. Call the endpoint without payment: GET ${API_URL}/api/marketplace/gateway/{id} answers 402 with the accepted payment requirements`,
    '3. Sign one of the requirements and repeat the call with the base64 payload in the X-PAYMENT header',
    '4. Read the data from the body and the receipt from the X-PAYMENT-RESPONSE header',
    '',
    'Send an Idempotency-Key header to retry safely. A failed upstream is never charged.',
    '',
    '## Data APIs',
    '',
    ...data.map(
      (product) =>
        `- [${product.name}](${API_URL}${product.endpoint ?? ''}): ${product.description} ` +
        `Price ${usdc(product.price)} ${product.currency} per call on ${product.network}` +
        `${product.credits ? ` or ${product.credits} credits` : ''}. ` +
        `${product.stats.calls30d} paid calls in the last 30 days. Docs: ${origin}/products/${product.slug}`,
    ),
    '',
    '## Reference',
    '',
    `- [OpenAPI specification](${API_URL}/openapi.yaml)`,
    `- [Marketplace statistics](${API_URL}/api/marketplace/stats)`,
    `- [Interactive playground](${origin}/playground)`,
    '',
  ]
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
