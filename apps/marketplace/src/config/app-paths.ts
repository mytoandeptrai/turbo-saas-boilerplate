// Single source of truth for all Next.js route paths

type Query = Record<string, string | undefined>

function withQuery(pathname: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) params.set(key, value)
  }
  const search = params.toString()
  return search ? `${pathname}?${search}` : pathname
}

export const appPaths = {
  home: { href: '/' },
  catalog: {
    href: '/catalog',
    getHref: (query?: { type?: string; sort?: string; view?: string }) =>
      withQuery('/catalog', query),
  },
  products: {
    detail: { getHref: (slug: string) => `/products/${slug}` },
  },
  merchants: {
    href: '/merchants',
    detail: { getHref: (slug: string) => `/merchants/${slug}` },
  },
  playground: {
    href: '/playground',
    getHref: (product?: string) => withQuery('/playground', { product }),
  },
  cart: { href: '/cart' },
  orders: { href: '/orders' },
  wallet: { href: '/wallet' },
  llms: { href: '/llms.txt' },
  auth: {
    login: {
      href: '/login',
      getHref: (redirectTo?: string | null) =>
        withQuery('/login', { redirectTo: redirectTo ?? undefined }),
    },
  },
  seller: {
    href: '/seller',
    products: { href: '/seller/products' },
    orders: { href: '/seller/orders' },
    transactions: { href: '/seller/transactions' },
    business: { href: '/seller/business' },
    settings: { href: '/seller/settings' },
  },
  admin: {
    href: '/admin',
    merchants: { href: '/admin/merchants' },
    products: { href: '/admin/products' },
    providers: { href: '/admin/providers' },
    transactions: { href: '/admin/transactions' },
    reconciliation: { href: '/admin/reconciliation' },
    settings: { href: '/admin/settings' },
  },
} as const

/** Route prefixes that require a signed-in user (enforced in src/proxy.ts) */
export const protectedPaths = [
  appPaths.orders.href,
  appPaths.wallet.href,
  appPaths.seller.href,
  appPaths.admin.href,
] as const
