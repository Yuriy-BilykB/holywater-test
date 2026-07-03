import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1782859901774 implements MigrationInterface {
  name = 'InitSchema1782859901774';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TYPE "public"."book_genre_enum" AS ENUM('Fiction', 'Non-Fiction', 'Fantasy', 'Science-Fiction', 'Mystery', 'Thriller', 'Romance', 'Horror', 'Biography', 'History', 'Poetry', 'Children')`,
    );
    await queryRunner.query(
      `CREATE TABLE "book" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "description" text, "genre" "public"."book_genre_enum" NOT NULL, "publicationYear" integer NOT NULL, "authorId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3afef72ec8f80e6e5c310b28a4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c10a44a29ef231062f22b1b7ac" ON "book"  ("title") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e0c327ea08b66445e4eb1ee901" ON "book"  ("genre") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a23e4baaae1294f8b16a916894" ON "book"  ("publicationYear") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_66a4f0f47943a0d99c16ecf90b" ON "book"  ("authorId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "author" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "bio" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5a0e79799d372fe56f2f3fa6871" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d3962fd11a54d87f927e84d108" ON "author"  ("name") `,
    );
    await queryRunner.query(
      `ALTER TABLE "book" ADD CONSTRAINT "FK_66a4f0f47943a0d99c16ecf90b2" FOREIGN KEY ("authorId") REFERENCES "author"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "book" DROP CONSTRAINT "FK_66a4f0f47943a0d99c16ecf90b2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d3962fd11a54d87f927e84d108"`,
    );
    await queryRunner.query(`DROP TABLE "author"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_66a4f0f47943a0d99c16ecf90b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a23e4baaae1294f8b16a916894"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e0c327ea08b66445e4eb1ee901"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c10a44a29ef231062f22b1b7ac"`,
    );
    await queryRunner.query(`DROP TABLE "book"`);
    await queryRunner.query(`DROP TYPE "public"."book_genre_enum"`);
  }
}
