import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTrigramIndexes1782859928399 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_book_title_trgm" ON "book" USING gin ("title" gin_trgm_ops)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_book_description_trgm" ON "book" USING gin ("description" gin_trgm_ops)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_author_name_trgm" ON "author" USING gin ("name" gin_trgm_ops)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_author_name_trgm"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_book_description_trgm"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_book_title_trgm"`);
  }
}
