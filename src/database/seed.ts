import 'dotenv/config';
import { faker } from '@faker-js/faker';

import { Author } from '../author/author.entity';
import { Book } from '../book/book.entity';
import { BookGenre } from '../book/book-genre.enum';
import { AppDataSource } from './data-source';

const AUTHOR_COUNT = 10;
const BOOK_COUNT = 1000;
const INSERT_CHUNK = 200;

async function seed(): Promise<void> {
  const dataSource = await AppDataSource.initialize();

  try {
    await dataSource.transaction(async (manager) => {
      const authorRepo = manager.getRepository(Author);
      const bookRepo = manager.getRepository(Book);

      await bookRepo.deleteAll();
      await authorRepo.deleteAll();

      const authors = await authorRepo.save(
        Array.from({ length: AUTHOR_COUNT }, () =>
          authorRepo.create({
            name: faker.book.author(),
            bio: faker.lorem.paragraph(),
          }),
        ),
      );

      const genres = Object.values(BookGenre);
      const books = Array.from({ length: BOOK_COUNT }, () =>
        bookRepo.create({
          title: faker.book.title(),
          description: faker.lorem.sentences({ min: 1, max: 3 }),
          genre: faker.helpers.arrayElement(genres),
          publicationYear: faker.number.int({ min: 1950, max: 2025 }),
          author: faker.helpers.arrayElement(authors),
        }),
      );

      await bookRepo.save(books, { chunk: INSERT_CHUNK });

      console.log(
        `Seeded ${authors.length} authors and ${books.length} books successfully.`,
      );
    });
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
