# Marketplace Phase 1

Phase 1 sells fixed-price JSON data APIs to AI agents over x402, on Base in USDC only.
Signet owns merchants, businesses, receiving wallets, API keys, verification and settlement;
the marketplace owns products, discovery, the 402 flow and the upstream call.

The wider marketplace (goods, credits, Model B/C sourcing, merchant directory, accounting) is
still in the code base and is switched off by feature flags.

## Run it

```bash
docker compose -f docker/docker-compose.yml up -d      # PostgreSQL + Redis
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/marketplace/.env.example apps/marketplace/.env
pnpm --filter @workspace/database build
pnpm --filter @workspace/database db:reset             # drops and migrates the database
pnpm --filter @workspace/database db:seed
pnpm --filter api dev                                  # http://localhost:3000
pnpm --filter marketplace dev                          # http://localhost:8081
```

Sign in as `merchant@example.com` / `12345678`, then open **Seller → Settings**.

## Fake Signet keys

| API key                    | Signet merchant  | Business    | Use it to                                 |
| -------------------------- | ---------------- | ----------- | ----------------------------------------- |
| `sk_test_signet_data_0001` | `mer_signetdata` | Signet Data | connect the seeded business               |
| `sk_test_signet_labs_0002` | `mer_signetdata` | Signet Labs | switch business (disconnect first)        |
| `sk_test_other_corp_0003`  | `mer_othercorp`  | Other Corp  | see `API key belongs to another merchant` |
| anything else              |                  |             | see `Invalid Signet API key`              |

Keys are encrypted at rest (`ENCRYPTION_KEY`, AES-256-GCM); the API only ever returns the last
four characters. A merchant has one connected business at a time. Disconnecting only switches the
business off (`connected = false`): its products, transactions and encrypted key stay, so the
SA sync keeps running for it. Connecting the same business again replaces the key and switches
it back on.

## Switches (apps/api/.env)

| Variable                   | Default | Meaning                                                                                         |
| -------------------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `SIGNET_MODE`              | `mock`  | `mock` uses `MockSignetClient`; `live` is reserved for the real SDK                             |
| `UPSTREAM_MODE`            | `mock`  | `mock` answers in-process; `http` calls `upstream_url` (10 s timeout)                           |
| `SA_SYNC_INTERVAL_SECONDS` | `300`   | how often the SA transactions of every business with a key are synced; `0` switches the job off |
| `ENCRYPTION_KEY`           | dev key | at least 32 characters; required in production, the API does not start without it               |
| `FEATURE_ECOMMERCE`        | off     | goods, cart, orders                                                                             |
| `FEATURE_CREDITS`          | off     | prepaid credit packages and credit-paid calls                                                   |
| `FEATURE_SOURCING`         | off     | Model B/C providers, datasets, payouts                                                          |
| `FEATURE_MULTI_MERCHANT`   | off     | merchant directory, self-registered businesses, manual product management                       |
| `FEATURE_ACCOUNTING`       | off     | accounting reports and the platform admin area                                                  |

A route of a disabled feature answers 404. The web app has the same switches as
`NEXT_PUBLIC_FEATURE_*` in `apps/marketplace/.env`; keep both sides in step.

## What the mock does

- `getBusinessByApiKey`, `verify` and `settle` take about 300 ms and never leave the process.
- `verify` checks network, recipient, amount and expiry of the signed payment.
- `settle` returns a deterministic fake transaction hash. Nothing touches a blockchain.
- A payment from `0x…dead` fails verification; one from `0x…beef` verifies and fails settlement.
  The playground signs as these payers when a failure is selected.
- With `UPSTREAM_MODE=mock`, an upstream URL containing `/fail` (or `?simulate=upstream_error`)
  fails, so the gateway answers 503 and does not settle.
- `listSaTransactions` reads a "chain" kept in memory: every settlement lands on it except
  each third one, and every business gets one transfer of 2.5 USDC that no sale explains.
  The list is paged by a cursor and is lost when the API restarts.
- `POST /api/marketplace/agent/sign` stands in for the agent wallet.

## Product CSV

Upload it in **Seller → Products**. Valid rows replace the whole catalog of the connected
business; invalid rows are reported with their row number; when no row is valid nothing changes.
Transactions of removed products are kept with the product name.

```csv
product_id,name,description,category,tags,product_type,http_method,price,pay_to,upstream_url,upstream_auth_header,upstream_auth_value,dynamic,dynamic_examples,cache_ttl_seconds,active
whale-top,Top Whale Wallets,Largest on-chain holders per token,crypto,whales|holders,api,GET,0.05,0x1111111111111111111111111111111111111111,https://data.signet.example/v1/whales/top,x-api-key,upstream-secret-123,no,,60,yes
token-price,Token Spot Price,Latest USD price of a token by symbol,crypto,price|token,api,GET,0.002,0x2222222222222222222222222222222222222222,https://data.signet.example/v1/price/<SYMBOL>,,,yes,ETH;BTC;USDC,0,yes
flaky-feed,Flaky Feed,Demo: the data source always fails so the call is not charged,demo,demo,api,GET,0.01,0x1111111111111111111111111111111111111111,https://data.signet.example/v1/fail,,,no,,0,
draft-api,Draft API,Not listed yet,demo,,api,GET,1,0x1111111111111111111111111111111111111111,https://data.signet.example/v1/draft,,,no,,0,no
```

Rules: `product_id` is lowercase letters, digits and hyphens and unique across the marketplace;
`product_type` is `api`; `http_method` is `GET`; `price` is USDC with up to six decimals;
`pay_to` is a Base wallet of the connected business; `upstream_url` is public HTTPS (localhost
and private addresses are refused); the auth header and value come together and the value is
encrypted; `dynamic=yes` needs exactly one `<NAME>` placeholder in the URL; `tags` are separated
by `|` (`;` is still read).

`cache_ttl_seconds` is optional: a whole number from 0 to 86400, default 0. Within that time the
gateway answers a paid call from its in-memory cache (`X-Cache: HIT`) and does not call the
upstream again; the call is still paid.

Credit is not supported yet: a row with a value in a `payment_mode` or `credits` column is
rejected with `credit is not supported yet`. Empty cells in those columns are ignored.

## Transactions and reconciliation

**Seller → Transactions** shows, per sale, the receiving SA (`pay_to`), a reconciliation status
and the tx hash linked to BaseScan. It filters by SA and totals the revenue per SA.

A job reads the incoming transfers of every business that has a Signet key (connected or not)
through `SignetClient.listSaTransactions(apiKey, sinceCursor)`, every
`SA_SYNC_INTERVAL_SECONDS`, and on demand with **Sync now**. Transfers are stored in
`mp_sa_transactions`, unique by `(tx_hash, log_index)`, so a repeated sync adds nothing.

| Status             | Meaning                                                             |
| ------------------ | ------------------------------------------------------------------- |
| `pending`          | settled sale, transfer not seen yet                                 |
| `matched`          | a transfer with the same `tx_hash` reached the sale's `pay_to`      |
| `missing_onchain`  | still no transfer 30 minutes after the sale                         |
| `unknown_incoming` | a transfer to an SA with no sale behind it, listed in its own table |

**Sync now** does not call Signet inside the request. It marks the business
(`mp_businesses.sync_requested_at`) and answers `202` with `syncing: true`; asking again while a
sync is queued changes nothing, and asking while it is being read adds one more read at most, so
a seller cannot flood Signet. A single worker serves the
queue: requested businesses first, then, on every periodic run, every business with a key. The
page polls `GET …/sync` every 2 seconds until `syncing` is false, then reloads its tables. A
request left behind by a stopped process is served when the API starts again.

The page shows when the last sync ran and warns when it failed (for example a revoked key).
The seed has `matched`, `missing_onchain` and `unknown_incoming` rows; a new sale starts as
`pending`. BaseScan does not know the mock hashes.

```bash
GET  /api/marketplace/seller/businesses/:id/transactions?payTo=0x…   # filter by SA
GET  /api/marketplace/seller/businesses/:id/revenue                  # total and bySa
GET  /api/marketplace/seller/businesses/:id/incoming                 # unknown_incoming
GET  /api/marketplace/seller/businesses/:id/sync                     # syncing, lastSyncedAt, syncError
POST /api/marketplace/seller/businesses/:id/sync                     # queue a sync (202)
```

## Agent flow

```bash
curl "http://localhost:3000/api/discovery?q=price"          # products, no upstream details
curl -i http://localhost:3000/api/x402/whale-top            # 402 with the payment terms
curl -i http://localhost:3000/api/x402/whale-top \
  -H "X-PAYMENT: <signed payment>" -H "Idempotency-Key: <uuid>"   # verify → upstream → settle → 200
curl -i http://localhost:3000/api/x402/token-price/ETH      # dynamic product
```

The same payment or idempotency key never settles twice: the stored answer is replayed with
`Idempotent-Replayed: true`. The playground at `/playground` walks through every step.

## Tests

```bash
pnpm --filter api test        # unit
pnpm --filter api test:e2e    # includes src/__tests__/marketplace-phase1.e2e-spec.ts
```
