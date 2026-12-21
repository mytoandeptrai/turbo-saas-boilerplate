# marketplace

> Agent Data Marketplace storefront built on Next.js 16 App Router: a public catalog of paid data APIs, digital goods and prepaid credit packages, with seller and operator back offices. It follows the same architecture as `apps/admin-shadcn`.

## Tech Stack

| Category      | Technology                                                                  |
| ------------- | --------------------------------------------------------------------------- |
| Framework     | Next.js 16 (App Router, Turbopack) + React Compiler                         |
| UI            | @workspace/ui (@base-ui/react) · Tailwind CSS v4 · shadcn/ui · lucide-react |
| i18n          | next-intl (EN/VI, cookie based, unprefixed URLs)                            |
| Forms         | react-hook-form · zod · @hookform/resolvers                                 |
| Data Fetching | openapi-fetch · openapi-react-query · TanStack Query v5                     |
| Tables        | @tanstack/react-table                                                       |
| API Types     | @workspace/api-types (auto-generated — never hand-write)                    |
| Testing       | Vitest · @testing-library/react · MSW                                       |

## Quick Start

```bash
cp .env.example .env
# Ensure apps/api is running on port 3000
pnpm dev   # http://localhost:8081 (Turbopack)
```

Seed logins (password `12345678`): `user@example.com`, `merchant@example.com`, `admin@example.com`.

## Commands

| Command          | Description                                 |
| ---------------- | ------------------------------------------- |
| `pnpm dev`       | Start dev server with Turbopack (port 8081) |
| `pnpm build`     | Production build                            |
| `pnpm test`      | Run unit tests                              |
| `pnpm typecheck` | Type-check without emitting                 |
| `pnpm lint:fix`  | Lint and auto-fix                           |
| `pnpm deps`      | Check the import boundaries                 |

## Directory Structure

```
messages/                      # next-intl catalogs (en.json, vi.json)
public/                        # Static files (robots.txt)
src/
├── app/                       # Next.js App Router — routing only, no business logic
│   ├── (auth)/                # /login
│   ├── (storefront)/          # Public pages: / /products/[slug] /merchants /playground /cart
│   ├── (protected)/           # Proxy-guarded pages: /orders /wallet /seller/* /admin/*
│   ├── llms.txt/              # Plain-text catalog for agents
│   ├── sitemap.ts             # Public routes, products and merchants
│   ├── error.tsx              # Route error boundary
│   └── global-error.tsx       # Root layout error boundary
├── features/                  # Business logic organized by domain
│   └── <name>/
│       ├── components/        # Feature-scoped components (optional)
│       ├── hooks/             # Feature-scoped hooks (optional)
│       └── <entry>.tsx        # Feature entry component
├── components/                # Cross-feature shared components
│   └── data-table/            # Same DataTable as admin-shadcn
├── hooks/                     # Cross-feature shared hooks
├── i18n/                      # next-intl request config and locale helpers
├── lib/
│   ├── api-client.ts          # HTTP client (Bearer token, auto-refresh)
│   ├── api.ts                 # openapi-react-query hooks ($api)
│   ├── react-query.ts         # QueryClient configuration
│   └── token.ts               # Cookie token management
├── config/
│   ├── env.ts                 # Env vars (@t3-oss/env-nextjs + zod) — import from here
│   └── app-paths.ts           # Route paths (single source of truth — never hardcode strings)
├── testing/                   # Vitest setup, render helper, MSW handlers, fixtures
└── proxy.ts                   # Redirects signed-out visitors away from protected routes
```

## Features

| Feature      | Route                                                                                       | Description                                 |
| ------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `auth`       | `/login`                                                                                    | Login                                       |
| `catalog`    | `/` `/products/[slug]`                                                                      | Catalog (card and table view), product page |
| `merchants`  | `/merchants` `/merchants/[slug]`                                                            | Merchant directory and storefronts          |
| `playground` | `/playground`                                                                               | Step through an x402 paid call              |
| `cart`       | `/cart`                                                                                     | Cart and checkout                           |
| `orders`     | `/orders`                                                                                   | Buyer orders                                |
| `wallet`     | `/wallet`                                                                                   | Wallet, credits, payment ledger             |
| `seller`     | `/seller` `/seller/products` `/seller/orders` `/seller/transactions` `/seller/business`     | Seller back office                          |
| `admin`      | `/admin` `/admin/merchants` `/admin/products` `/admin/providers` `/admin/transactions` etc. | Operator back office                        |

## List Pages

Every list page uses the admin-shadcn pattern:

- `TablePageHeader` with `title`, `description` (record count) and `actions`
- Filters live in `actions` as `Select` / `Input` from `@workspace/ui`; state is `useState`, sent as query params, and the page resets to 1 on change
- `DataTable` receives `isLoading` and `emptyText`
- `TablePagination` below the table

The catalog keeps its filters in the URL so that a filtered view can be shared.

## Key Conventions

- **App Router pages**: export `metadata` and compose feature components. No JSX structure or business logic — push it down to `features/`.
- **Route paths**: always import from `config/app-paths.ts` (`appPaths`). Never hardcode path strings.
- **Env vars**: import from `config/env.ts` (`env`), never access `process.env` directly.
- **@workspace/ui**: based on `@base-ui/react`, does not support Radix-style `asChild`. Use the `render` prop.
- **Feature files**: no barrel `index.ts` — import directly from source files.
- **API types**: always use the typed `$api` / `apiClient`. Never write API types by hand.
- **Text**: every user-facing string goes through next-intl, in both `messages/en.json` and `messages/vi.json`.

## Testing

```bash
pnpm test           # Run all unit tests
```

- Tests are co-located with source files: `foo.tsx` + `foo.test.tsx`
- API calls are intercepted by MSW (`src/testing/msw/`)
- Global mocks: `next/navigation` (useRouter / useSearchParams / usePathname / redirect)
