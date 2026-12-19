import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLegalAcceptances1797552000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "legal_acceptances" (
        "user_id" bigint NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
        "document" varchar(16) NOT NULL CHECK ("document" IN ('privacy', 'terms')),
        "version" varchar(64) NOT NULL,
        "accepted_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY ("user_id", "document", "version")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "legal_acceptances"');
  }
}
