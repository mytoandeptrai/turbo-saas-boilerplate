import type { MigrationInterface, QueryRunner } from 'typeorm'

const UP = [
  `CREATE TYPE login_status AS ENUM (
      'success',
      'failed'
  )`,
  `CREATE TYPE user_role AS ENUM (
      'ADMIN',
      'USER'
  )`,
  `CREATE TABLE accounts (
      id text NOT NULL,
      user_id text NOT NULL,
      account_id text NOT NULL,
      provider_id text NOT NULL,
      access_token text,
      refresh_token text,
      id_token text,
      access_token_expires_at timestamp(6) with time zone,
      refresh_token_expires_at timestamp(6) with time zone,
      scope text,
      password text,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE articles (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      title text NOT NULL,
      content text NOT NULL,
      slug text NOT NULL,
      status text DEFAULT 'draft'::text NOT NULL,
      tags jsonb DEFAULT '[]'::jsonb NOT NULL,
      category text DEFAULT 'other'::text NOT NULL,
      author text DEFAULT ''::text NOT NULL,
      view_count integer DEFAULT 0 NOT NULL,
      is_pinned boolean DEFAULT false NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      published_at timestamp(6) with time zone,
      search_vector tsvector DEFAULT ''::tsvector NOT NULL
  )`,
  `CREATE TABLE audit_logs (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      action text NOT NULL,
      actor_id text,
      actor_email text,
      actor_name text,
      resource_type text,
      resource_id text,
      before jsonb,
      after jsonb,
      detail jsonb,
      ip_address text,
      user_agent text,
      request_id text,
      occurred_at timestamp(6) with time zone,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE jobs (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      type text NOT NULL,
      status text DEFAULT 'pending'::text NOT NULL,
      payload jsonb DEFAULT '{}'::jsonb NOT NULL,
      result jsonb,
      error jsonb,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE login_logs (
      id text NOT NULL,
      user_id text,
      email text NOT NULL,
      status login_status NOT NULL,
      ip_address text,
      user_agent text,
      fail_reason text,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_api_sources (
      product_id uuid NOT NULL,
      upstream_url text NOT NULL,
      provider_id uuid,
      dataset_id uuid,
      share_bps integer,
      unit_cost bigint DEFAULT 0 NOT NULL,
      cache_ttl integer DEFAULT 60 NOT NULL,
      timeout_ms integer DEFAULT 10000 NOT NULL
  )`,
  `CREATE TABLE mp_businesses (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      owner_id text NOT NULL,
      signet_business_id text NOT NULL,
      merchant_id text NOT NULL,
      name text NOT NULL,
      slug text NOT NULL,
      description text DEFAULT ''::text NOT NULL,
      category text DEFAULT 'general'::text NOT NULL,
      is_company boolean DEFAULT false NOT NULL,
      status text DEFAULT 'pending'::text NOT NULL,
      smart_accounts jsonb DEFAULT '{}'::jsonb NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_cost_entries (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      transaction_id uuid NOT NULL,
      kind text NOT NULL,
      amount bigint NOT NULL,
      provider_id uuid,
      payout_id uuid,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_credit_accounts (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      business_id uuid NOT NULL,
      payer text NOT NULL,
      balance integer DEFAULT 0 NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_credit_ledger (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      account_id uuid NOT NULL,
      kind text NOT NULL,
      amount integer NOT NULL,
      reference text DEFAULT ''::text NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_datasets (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      provider_id uuid NOT NULL,
      name text NOT NULL,
      acquisition_cost bigint NOT NULL,
      rights text DEFAULT ''::text NOT NULL,
      rights_status text DEFAULT 'pending'::text NOT NULL,
      storage_ref text NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_orders (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      order_no text NOT NULL,
      business_id uuid NOT NULL,
      payer text NOT NULL,
      customer_name text NOT NULL,
      customer_email text NOT NULL,
      shipping_address text NOT NULL,
      status text DEFAULT 'init'::text NOT NULL,
      items jsonb DEFAULT '[]'::jsonb NOT NULL,
      total bigint NOT NULL,
      tx_hash text,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_payouts (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      provider_id uuid NOT NULL,
      period_start timestamp(6) with time zone NOT NULL,
      period_end timestamp(6) with time zone NOT NULL,
      amount bigint NOT NULL,
      entry_count integer NOT NULL,
      tx_hash text NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_products (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      business_id uuid NOT NULL,
      slug text NOT NULL,
      product_type text NOT NULL,
      name text NOT NULL,
      description text DEFAULT ''::text NOT NULL,
      category text DEFAULT 'general'::text NOT NULL,
      price bigint NOT NULL,
      currency character varying(8) DEFAULT 'USDC'::character varying NOT NULL,
      network text DEFAULT 'base-sepolia'::text NOT NULL,
      pay_to text NOT NULL,
      source character varying(1),
      dynamic boolean DEFAULT false NOT NULL,
      status text DEFAULT 'active'::text NOT NULL,
      stock integer,
      image_url text,
      credits integer,
      sample jsonb,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_providers (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      name text NOT NULL,
      contract_ref text DEFAULT ''::text NOT NULL,
      share_bps integer DEFAULT 0 NOT NULL,
      payout_address text DEFAULT ''::text NOT NULL,
      status text DEFAULT 'active'::text NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_settings (
      id text DEFAULT 'default'::text NOT NULL,
      platform_fee_bps integer DEFAULT 200 NOT NULL,
      signet_fee_bps integer DEFAULT 50 NOT NULL,
      commission_bps integer DEFAULT 1000 NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE mp_transactions (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      biz_tx_id text NOT NULL,
      idempotency_key text NOT NULL,
      business_id uuid NOT NULL,
      product_id uuid,
      order_id uuid,
      kind text NOT NULL,
      source character varying(1),
      payer text NOT NULL,
      pay_to text NOT NULL,
      amount bigint NOT NULL,
      credits_used integer DEFAULT 0 NOT NULL,
      revenue bigint DEFAULT 0 NOT NULL,
      signet_fee bigint DEFAULT 0 NOT NULL,
      status text NOT NULL,
      cache_hit boolean DEFAULT false NOT NULL,
      tx_hash text,
      failure_reason text,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE orders (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      user_id text NOT NULL,
      status text DEFAULT 'pending_payment'::text NOT NULL,
      items jsonb DEFAULT '[]'::jsonb NOT NULL,
      total_amount numeric(10,2) NOT NULL,
      currency character varying(3) DEFAULT 'CNY'::character varying NOT NULL,
      version integer DEFAULT 0 NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE sessions (
      id text NOT NULL,
      user_id text NOT NULL,
      token text NOT NULL,
      expires_at timestamp(6) with time zone NOT NULL,
      impersonated_by text,
      ip_address text,
      user_agent text,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE todos (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      title text NOT NULL,
      description text,
      is_completed boolean DEFAULT false NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE users (
      id text NOT NULL,
      name text NOT NULL,
      email text NOT NULL,
      email_verified boolean DEFAULT false NOT NULL,
      image text,
      role user_role DEFAULT 'USER'::user_role NOT NULL,
      banned boolean DEFAULT false,
      ban_reason text,
      ban_expires timestamp(6) without time zone,
      username text DEFAULT ''::text NOT NULL,
      display_username text DEFAULT ''::text NOT NULL,
      display_name character varying(50),
      bio character varying(500),
      preferences jsonb DEFAULT '{}'::jsonb NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE verifications (
      id text NOT NULL,
      identifier text NOT NULL,
      value text NOT NULL,
      expires_at timestamp(6) with time zone NOT NULL,
      created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
      updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
  )`,
  `ALTER TABLE accounts ADD CONSTRAINT accounts_pkey PRIMARY KEY (id)`,
  `ALTER TABLE articles ADD CONSTRAINT articles_pkey PRIMARY KEY (id)`,
  `ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE jobs ADD CONSTRAINT jobs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE login_logs ADD CONSTRAINT login_logs_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_api_sources ADD CONSTRAINT mp_api_sources_pkey PRIMARY KEY (product_id)`,
  `ALTER TABLE mp_businesses ADD CONSTRAINT mp_businesses_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_cost_entries ADD CONSTRAINT mp_cost_entries_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_credit_accounts ADD CONSTRAINT mp_credit_accounts_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_credit_ledger ADD CONSTRAINT mp_credit_ledger_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_datasets ADD CONSTRAINT mp_datasets_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_orders ADD CONSTRAINT mp_orders_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_payouts ADD CONSTRAINT mp_payouts_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_products ADD CONSTRAINT mp_products_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_providers ADD CONSTRAINT mp_providers_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_settings ADD CONSTRAINT mp_settings_pkey PRIMARY KEY (id)`,
  `ALTER TABLE mp_transactions ADD CONSTRAINT mp_transactions_pkey PRIMARY KEY (id)`,
  `ALTER TABLE orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id)`,
  `ALTER TABLE sessions ADD CONSTRAINT sessions_pkey PRIMARY KEY (id)`,
  `ALTER TABLE todos ADD CONSTRAINT todos_pkey PRIMARY KEY (id)`,
  `ALTER TABLE users ADD CONSTRAINT users_pkey PRIMARY KEY (id)`,
  `ALTER TABLE verifications ADD CONSTRAINT verifications_pkey PRIMARY KEY (id)`,
  `CREATE UNIQUE INDEX accounts_provider_account_idx ON accounts USING btree (provider_id, account_id)`,
  `CREATE INDEX "accounts_userId_idx" ON accounts USING btree (user_id)`,
  `CREATE INDEX articles_search_vector_idx ON articles USING gin (search_vector)`,
  `CREATE INDEX articles_slug_idx ON articles USING btree (slug)`,
  `CREATE UNIQUE INDEX articles_slug_key ON articles USING btree (slug)`,
  `CREATE INDEX articles_status_idx ON articles USING btree (status)`,
  `CREATE INDEX audit_logs_action_idx ON audit_logs USING btree (action)`,
  `CREATE INDEX audit_logs_actor_id_idx ON audit_logs USING btree (actor_id)`,
  `CREATE INDEX audit_logs_created_at_idx ON audit_logs USING btree (created_at)`,
  `CREATE INDEX audit_logs_occurred_at_idx ON audit_logs USING btree (occurred_at)`,
  `CREATE INDEX audit_logs_resource_idx ON audit_logs USING btree (resource_type, resource_id)`,
  `CREATE INDEX jobs_status_idx ON jobs USING btree (status)`,
  `CREATE INDEX jobs_type_idx ON jobs USING btree (type)`,
  `CREATE INDEX login_logs_created_at_idx ON login_logs USING btree (created_at)`,
  `CREATE INDEX login_logs_user_id_idx ON login_logs USING btree (user_id)`,
  `CREATE INDEX mp_businesses_owner_id_idx ON mp_businesses USING btree (owner_id)`,
  `CREATE UNIQUE INDEX mp_businesses_signet_business_id_key ON mp_businesses USING btree (signet_business_id)`,
  `CREATE UNIQUE INDEX mp_businesses_slug_key ON mp_businesses USING btree (slug)`,
  `CREATE INDEX mp_businesses_status_idx ON mp_businesses USING btree (status)`,
  `CREATE INDEX mp_cost_entries_provider_payout_idx ON mp_cost_entries USING btree (provider_id, payout_id)`,
  `CREATE INDEX mp_cost_entries_transaction_idx ON mp_cost_entries USING btree (transaction_id)`,
  `CREATE UNIQUE INDEX mp_credit_accounts_business_payer_idx ON mp_credit_accounts USING btree (business_id, payer)`,
  `CREATE INDEX mp_credit_ledger_account_idx ON mp_credit_ledger USING btree (account_id, created_at)`,
  `CREATE INDEX mp_datasets_provider_id_idx ON mp_datasets USING btree (provider_id)`,
  `CREATE INDEX mp_orders_business_status_idx ON mp_orders USING btree (business_id, status)`,
  `CREATE UNIQUE INDEX mp_orders_order_no_key ON mp_orders USING btree (order_no)`,
  `CREATE INDEX mp_orders_payer_idx ON mp_orders USING btree (payer)`,
  `CREATE INDEX mp_payouts_provider_id_idx ON mp_payouts USING btree (provider_id)`,
  `CREATE INDEX mp_products_business_id_idx ON mp_products USING btree (business_id)`,
  `CREATE UNIQUE INDEX mp_products_slug_key ON mp_products USING btree (slug)`,
  `CREATE INDEX mp_products_type_status_idx ON mp_products USING btree (product_type, status)`,
  `CREATE UNIQUE INDEX mp_providers_name_key ON mp_providers USING btree (name)`,
  `CREATE UNIQUE INDEX mp_transactions_biz_tx_id_key ON mp_transactions USING btree (biz_tx_id)`,
  `CREATE INDEX mp_transactions_business_idx ON mp_transactions USING btree (business_id, created_at)`,
  `CREATE INDEX mp_transactions_created_at_idx ON mp_transactions USING btree (created_at)`,
  `CREATE UNIQUE INDEX mp_transactions_idempotency_key_key ON mp_transactions USING btree (idempotency_key)`,
  `CREATE INDEX mp_transactions_payer_idx ON mp_transactions USING btree (payer)`,
  `CREATE INDEX orders_status_idx ON orders USING btree (status)`,
  `CREATE INDEX orders_user_id_idx ON orders USING btree (user_id)`,
  `CREATE INDEX sessions_expires_at_idx ON sessions USING btree (expires_at)`,
  `CREATE UNIQUE INDEX sessions_token_idx ON sessions USING btree (token)`,
  `CREATE INDEX sessions_user_id_idx ON sessions USING btree (user_id)`,
  `CREATE UNIQUE INDEX users_email_idx ON users USING btree (email)`,
  `CREATE UNIQUE INDEX users_username_idx ON users USING btree (username)`,
  `CREATE INDEX verifications_identifier_idx ON verifications USING btree (identifier)`,
  `ALTER TABLE accounts ADD CONSTRAINT accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE login_logs ADD CONSTRAINT login_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL`,
  `ALTER TABLE mp_api_sources ADD CONSTRAINT mp_api_sources_dataset_id_fkey FOREIGN KEY (dataset_id) REFERENCES mp_datasets(id) ON UPDATE CASCADE ON DELETE SET NULL`,
  `ALTER TABLE mp_api_sources ADD CONSTRAINT mp_api_sources_product_id_fkey FOREIGN KEY (product_id) REFERENCES mp_products(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_api_sources ADD CONSTRAINT mp_api_sources_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES mp_providers(id) ON UPDATE CASCADE ON DELETE SET NULL`,
  `ALTER TABLE mp_cost_entries ADD CONSTRAINT mp_cost_entries_payout_id_fkey FOREIGN KEY (payout_id) REFERENCES mp_payouts(id) ON UPDATE CASCADE ON DELETE SET NULL`,
  `ALTER TABLE mp_cost_entries ADD CONSTRAINT mp_cost_entries_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES mp_transactions(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_credit_accounts ADD CONSTRAINT mp_credit_accounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES mp_businesses(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_credit_ledger ADD CONSTRAINT mp_credit_ledger_account_id_fkey FOREIGN KEY (account_id) REFERENCES mp_credit_accounts(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_datasets ADD CONSTRAINT mp_datasets_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES mp_providers(id) ON UPDATE CASCADE ON DELETE RESTRICT`,
  `ALTER TABLE mp_orders ADD CONSTRAINT mp_orders_business_id_fkey FOREIGN KEY (business_id) REFERENCES mp_businesses(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_payouts ADD CONSTRAINT mp_payouts_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES mp_providers(id) ON UPDATE CASCADE ON DELETE RESTRICT`,
  `ALTER TABLE mp_products ADD CONSTRAINT mp_products_business_id_fkey FOREIGN KEY (business_id) REFERENCES mp_businesses(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_transactions ADD CONSTRAINT mp_transactions_business_id_fkey FOREIGN KEY (business_id) REFERENCES mp_businesses(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  `ALTER TABLE mp_transactions ADD CONSTRAINT mp_transactions_product_id_fkey FOREIGN KEY (product_id) REFERENCES mp_products(id) ON UPDATE CASCADE ON DELETE SET NULL`,
  `ALTER TABLE sessions ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE`,
]

const TABLES = [
  'accounts',
  'articles',
  'audit_logs',
  'jobs',
  'login_logs',
  'mp_api_sources',
  'mp_businesses',
  'mp_cost_entries',
  'mp_credit_accounts',
  'mp_credit_ledger',
  'mp_datasets',
  'mp_orders',
  'mp_payouts',
  'mp_products',
  'mp_providers',
  'mp_settings',
  'mp_transactions',
  'orders',
  'sessions',
  'todos',
  'users',
  'verifications',
]

const TYPES = ['login_status', 'user_role']

/** duplicate_table, duplicate_object, invalid_table_definition (second primary key) */
const ALREADY_EXISTS = new Set(['42P07', '42710', '42P16'])

/** Where the Prisma-built schema differs from the entities: timestamp defaults and index order */
const ADOPT = [
  `DO $$
   DECLARE col record;
   BEGIN
     FOR col IN
       SELECT table_name, column_name FROM information_schema.columns
       WHERE table_schema = current_schema() AND column_name IN ('created_at', 'updated_at')
     LOOP
       EXECUTE format('ALTER TABLE %I ALTER COLUMN %I SET DEFAULT now()', col.table_name, col.column_name);
     END LOOP;
   END $$`,
  `DROP INDEX mp_credit_ledger_account_idx`,
  `CREATE INDEX mp_credit_ledger_account_idx ON mp_credit_ledger USING btree (account_id, created_at)`,
  `DROP INDEX mp_transactions_business_idx`,
  `CREATE INDEX mp_transactions_business_idx ON mp_transactions USING btree (business_id, created_at)`,
]

function alreadyExists(error: unknown): boolean {
  const code = (error as { driverError?: { code?: string }; code?: string }).driverError?.code
  return code !== undefined && ALREADY_EXISTS.has(code)
}

/** Initial schema: identity, showcase and marketplace tables */
export class Init1797840000000 implements MigrationInterface {
  name = 'Init1797840000000'

  async up(queryRunner: QueryRunner): Promise<void> {
    // A database created by the former Prisma migrations already holds some or all of
    // these objects under the same names: adopt it by creating only what is missing.
    const adopting = await queryRunner.hasTable('_prisma_migrations')
    for (const statement of UP) {
      if (!adopting) {
        await queryRunner.query(statement)
        continue
      }
      await queryRunner.query('SAVEPOINT adopt_schema')
      try {
        await queryRunner.query(statement)
        await queryRunner.query('RELEASE SAVEPOINT adopt_schema')
      } catch (error) {
        if (!alreadyExists(error)) throw error
        await queryRunner.query('ROLLBACK TO SAVEPOINT adopt_schema')
      }
    }
    if (adopting) {
      for (const statement of ADOPT) {
        await queryRunner.query(statement)
      }
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // An adopted database held these tables before this migration ran: dropping them would
    // delete data the migration never created
    if (await queryRunner.hasTable('_prisma_migrations')) {
      throw new Error('Refusing to revert the initial migration of a database adopted from Prisma')
    }
    for (const table of TABLES) {
      await queryRunner.query(`DROP TABLE IF EXISTS "${table}" CASCADE`)
    }
    for (const type of TYPES) {
      await queryRunner.query(`DROP TYPE IF EXISTS "${type}"`)
    }
  }
}
