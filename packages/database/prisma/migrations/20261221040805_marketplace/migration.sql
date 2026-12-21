-- CreateTable
CREATE TABLE "mp_businesses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" TEXT NOT NULL,
    "signet_business_id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'general',
    "is_company" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "smart_accounts" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_providers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "contract_ref" TEXT NOT NULL DEFAULT '',
    "share_bps" INTEGER NOT NULL DEFAULT 0,
    "payout_address" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_datasets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "acquisition_cost" BIGINT NOT NULL,
    "rights" TEXT NOT NULL DEFAULT '',
    "rights_status" TEXT NOT NULL DEFAULT 'pending',
    "storage_ref" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_datasets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "product_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT 'general',
    "price" BIGINT NOT NULL,
    "currency" VARCHAR(8) NOT NULL DEFAULT 'USDC',
    "network" TEXT NOT NULL DEFAULT 'base-sepolia',
    "pay_to" TEXT NOT NULL,
    "source" VARCHAR(1),
    "dynamic" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active',
    "stock" INTEGER,
    "image_url" TEXT,
    "credits" INTEGER,
    "sample" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_api_sources" (
    "product_id" UUID NOT NULL,
    "upstream_url" TEXT NOT NULL,
    "provider_id" UUID,
    "dataset_id" UUID,
    "share_bps" INTEGER,
    "unit_cost" BIGINT NOT NULL DEFAULT 0,
    "cache_ttl" INTEGER NOT NULL DEFAULT 60,
    "timeout_ms" INTEGER NOT NULL DEFAULT 10000,

    CONSTRAINT "mp_api_sources_pkey" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "mp_orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_no" TEXT NOT NULL,
    "business_id" UUID NOT NULL,
    "payer" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_email" TEXT NOT NULL,
    "shipping_address" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'init',
    "items" JSONB NOT NULL DEFAULT '[]',
    "total" BIGINT NOT NULL,
    "tx_hash" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_credit_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "payer" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_credit_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_credit_ledger" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reference" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_credit_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "biz_tx_id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "business_id" UUID NOT NULL,
    "product_id" UUID,
    "order_id" UUID,
    "kind" TEXT NOT NULL,
    "source" VARCHAR(1),
    "payer" TEXT NOT NULL,
    "pay_to" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "credits_used" INTEGER NOT NULL DEFAULT 0,
    "revenue" BIGINT NOT NULL DEFAULT 0,
    "signet_fee" BIGINT NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "cache_hit" BOOLEAN NOT NULL DEFAULT false,
    "tx_hash" TEXT,
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_cost_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transaction_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "provider_id" UUID,
    "payout_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_cost_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_payouts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_id" UUID NOT NULL,
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "amount" BIGINT NOT NULL,
    "entry_count" INTEGER NOT NULL,
    "tx_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mp_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "platform_fee_bps" INTEGER NOT NULL DEFAULT 200,
    "signet_fee_bps" INTEGER NOT NULL DEFAULT 50,
    "commission_bps" INTEGER NOT NULL DEFAULT 1000,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mp_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mp_businesses_signet_business_id_key" ON "mp_businesses"("signet_business_id");

-- CreateIndex
CREATE UNIQUE INDEX "mp_businesses_slug_key" ON "mp_businesses"("slug");

-- CreateIndex
CREATE INDEX "mp_businesses_owner_id_idx" ON "mp_businesses"("owner_id");

-- CreateIndex
CREATE INDEX "mp_businesses_status_idx" ON "mp_businesses"("status");

-- CreateIndex
CREATE UNIQUE INDEX "mp_providers_name_key" ON "mp_providers"("name");

-- CreateIndex
CREATE INDEX "mp_datasets_provider_id_idx" ON "mp_datasets"("provider_id");

-- CreateIndex
CREATE UNIQUE INDEX "mp_products_slug_key" ON "mp_products"("slug");

-- CreateIndex
CREATE INDEX "mp_products_business_id_idx" ON "mp_products"("business_id");

-- CreateIndex
CREATE INDEX "mp_products_type_status_idx" ON "mp_products"("product_type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "mp_orders_order_no_key" ON "mp_orders"("order_no");

-- CreateIndex
CREATE INDEX "mp_orders_business_status_idx" ON "mp_orders"("business_id", "status");

-- CreateIndex
CREATE INDEX "mp_orders_payer_idx" ON "mp_orders"("payer");

-- CreateIndex
CREATE UNIQUE INDEX "mp_credit_accounts_business_payer_idx" ON "mp_credit_accounts"("business_id", "payer");

-- CreateIndex
CREATE INDEX "mp_credit_ledger_account_idx" ON "mp_credit_ledger"("account_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "mp_transactions_biz_tx_id_key" ON "mp_transactions"("biz_tx_id");

-- CreateIndex
CREATE UNIQUE INDEX "mp_transactions_idempotency_key_key" ON "mp_transactions"("idempotency_key");

-- CreateIndex
CREATE INDEX "mp_transactions_business_idx" ON "mp_transactions"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "mp_transactions_created_at_idx" ON "mp_transactions"("created_at");

-- CreateIndex
CREATE INDEX "mp_transactions_payer_idx" ON "mp_transactions"("payer");

-- CreateIndex
CREATE INDEX "mp_cost_entries_transaction_idx" ON "mp_cost_entries"("transaction_id");

-- CreateIndex
CREATE INDEX "mp_cost_entries_provider_payout_idx" ON "mp_cost_entries"("provider_id", "payout_id");

-- CreateIndex
CREATE INDEX "mp_payouts_provider_id_idx" ON "mp_payouts"("provider_id");

-- AddForeignKey
ALTER TABLE "mp_datasets" ADD CONSTRAINT "mp_datasets_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "mp_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_products" ADD CONSTRAINT "mp_products_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "mp_businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_api_sources" ADD CONSTRAINT "mp_api_sources_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "mp_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_api_sources" ADD CONSTRAINT "mp_api_sources_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "mp_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_api_sources" ADD CONSTRAINT "mp_api_sources_dataset_id_fkey" FOREIGN KEY ("dataset_id") REFERENCES "mp_datasets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_orders" ADD CONSTRAINT "mp_orders_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "mp_businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_credit_accounts" ADD CONSTRAINT "mp_credit_accounts_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "mp_businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_credit_ledger" ADD CONSTRAINT "mp_credit_ledger_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "mp_credit_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_transactions" ADD CONSTRAINT "mp_transactions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "mp_businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_transactions" ADD CONSTRAINT "mp_transactions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "mp_products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_cost_entries" ADD CONSTRAINT "mp_cost_entries_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "mp_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_cost_entries" ADD CONSTRAINT "mp_cost_entries_payout_id_fkey" FOREIGN KEY ("payout_id") REFERENCES "mp_payouts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mp_payouts" ADD CONSTRAINT "mp_payouts_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "mp_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
