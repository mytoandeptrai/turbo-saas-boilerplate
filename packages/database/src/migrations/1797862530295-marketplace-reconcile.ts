import type { MigrationInterface, QueryRunner } from 'typeorm'

export class MarketplaceReconcile1797862530295 implements MigrationInterface {
  name = 'MarketplaceReconcile1797862530295'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "mp_sa_transactions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "business_id" uuid NOT NULL, "sa_address" text NOT NULL, "tx_hash" text NOT NULL, "log_index" integer NOT NULL, "from_address" text NOT NULL, "amount" bigint NOT NULL, "asset" text NOT NULL, "block_number" bigint NOT NULL, "block_timestamp" TIMESTAMP(6) WITH TIME ZONE NOT NULL, "matched_transaction_id" uuid, "created_at" TIMESTAMP(6) WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "mp_sa_transactions_pkey" PRIMARY KEY ("id"))`)
    await queryRunner.query(`CREATE INDEX "mp_sa_transactions_business_idx" ON "mp_sa_transactions" ("business_id", "block_timestamp") `)
    await queryRunner.query(`CREATE UNIQUE INDEX "mp_sa_transactions_tx_hash_log_index_key" ON "mp_sa_transactions" ("tx_hash", "log_index") `)
    await queryRunner.query(`ALTER TABLE "mp_businesses" ADD "sync_cursor" text`)
    await queryRunner.query(`ALTER TABLE "mp_businesses" ADD "last_synced_at" TIMESTAMP(6) WITH TIME ZONE`)
    await queryRunner.query(`ALTER TABLE "mp_businesses" ADD "sync_error" text`)
    await queryRunner.query(`ALTER TABLE "mp_transactions" ADD "reconcile_status" text`)
    await queryRunner.query(`UPDATE "mp_transactions" SET "reconcile_status" = 'pending' WHERE "status" = 'settled' AND "tx_hash" IS NOT NULL`)
    await queryRunner.query(`CREATE INDEX "mp_transactions_tx_hash_idx" ON "mp_transactions" ("tx_hash") `)
    await queryRunner.query(`ALTER TABLE "mp_sa_transactions" ADD CONSTRAINT "mp_sa_transactions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "mp_businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE`)
    await queryRunner.query(`ALTER TABLE "mp_sa_transactions" ADD CONSTRAINT "mp_sa_transactions_matched_transaction_id_fkey" FOREIGN KEY ("matched_transaction_id") REFERENCES "mp_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "mp_sa_transactions" DROP CONSTRAINT "mp_sa_transactions_matched_transaction_id_fkey"`)
    await queryRunner.query(`ALTER TABLE "mp_sa_transactions" DROP CONSTRAINT "mp_sa_transactions_business_id_fkey"`)
    await queryRunner.query(`DROP INDEX "public"."mp_transactions_tx_hash_idx"`)
    await queryRunner.query(`ALTER TABLE "mp_transactions" DROP COLUMN "reconcile_status"`)
    await queryRunner.query(`ALTER TABLE "mp_businesses" DROP COLUMN "sync_error"`)
    await queryRunner.query(`ALTER TABLE "mp_businesses" DROP COLUMN "last_synced_at"`)
    await queryRunner.query(`ALTER TABLE "mp_businesses" DROP COLUMN "sync_cursor"`)
    await queryRunner.query(`DROP INDEX "public"."mp_sa_transactions_tx_hash_log_index_key"`)
    await queryRunner.query(`DROP INDEX "public"."mp_sa_transactions_business_idx"`)
    await queryRunner.query(`DROP TABLE "mp_sa_transactions"`)
  }
}
