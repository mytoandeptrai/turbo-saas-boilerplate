import type { MigrationInterface, QueryRunner } from 'typeorm'

export class MarketplaceSyncRequest1797865200000 implements MigrationInterface {
  name = 'MarketplaceSyncRequest1797865200000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "mp_businesses" ADD "sync_requested_at" TIMESTAMP(6) WITH TIME ZONE`)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "mp_businesses" DROP COLUMN "sync_requested_at"`)
  }
}
