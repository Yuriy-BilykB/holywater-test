import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Redis } from 'ioredis';
import request from 'supertest';
import { Repository } from 'typeorm';

import { AppModule } from '../src/app.module';
import { Author } from '../src/author/author.entity';
import { BookGenre } from '../src/book/book-genre.enum';
import { Book } from '../src/book/book.entity';
import { configureApp } from '../src/common/configure-app';
import { REDIS_CLIENT } from '../src/redis/redis.constants';

const MARKER = 'zqxmarker';

const SEARCH_QUERY = `
  query Search($input: SearchInput!) {
    search(input: $input) {
      books {
        total
        page
        limit
        totalPages
        hasNextPage
        items {
          title
          genre
          publicationYear
          author { name }
        }
      }
      authors {
        total
        items { name }
      }
    }
  }
`;

describe('search (e2e)', () => {
  let app: INestApplication;
  let authorRepo: Repository<Author>;
  let bookRepo: Repository<Book>;
  let redis: Redis;

  const search = (input: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .send({ query: SEARCH_QUERY, variables: { input } });

  const clearSearchCache = async () => {
    const keys = await redis.keys('search:*');
    if (keys.length) {
      await redis.del(...keys);
    }
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    authorRepo = app.get(getRepositoryToken(Author));
    bookRepo = app.get(getRepositoryToken(Book));
    redis = app.get(REDIS_CLIENT);

    const author = await authorRepo.save(
      authorRepo.create({ name: `${MARKER} Author`, bio: 'test author' }),
    );

    await bookRepo.save([
      bookRepo.create({
        title: `${MARKER} Dragons of Winter`,
        genre: BookGenre.Fantasy,
        publicationYear: 2005,
        description: 'a fantasy tale',
        author,
      }),
      bookRepo.create({
        title: `${MARKER} Dragons of Summer`,
        genre: BookGenre.Fantasy,
        publicationYear: 2015,
        description: 'a fantasy tale',
        author,
      }),
      bookRepo.create({
        title: `${MARKER} History of Rome`,
        genre: BookGenre.History,
        publicationYear: 1999,
        description: 'a history book',
        author,
      }),
      bookRepo.create({
        title: `${MARKER} Cooking Basics`,
        genre: BookGenre.NonFiction,
        publicationYear: 2020,
        description: 'a cookbook',
        author,
      }),
    ]);
  });

  afterAll(async () => {
    await clearSearchCache();
    await bookRepo
      .createQueryBuilder()
      .delete()
      .where('title ILIKE :m', { m: `%${MARKER}%` })
      .execute();
    await authorRepo.delete({ name: `${MARKER} Author` });
    await app.close();
  });

  beforeEach(() => clearSearchCache());

  it('searches across all entities (books and authors) in one query', async () => {
    const res = await search({ query: MARKER }).expect(200);
    const { search: result } = res.body.data;

    expect(result.books.total).toBe(4);
    expect(result.authors.total).toBe(1);
    expect(result.authors.items[0].name).toBe(`${MARKER} Author`);
  });

  it('matches multiple words (case-insensitive, partial) in the book bucket', async () => {
    const res = await search({ query: `${MARKER} DRAGONS` }).expect(200);
    const { search: result } = res.body.data;

    expect(result.books.total).toBe(2);
    for (const item of result.books.items) {
      expect(item.title.toLowerCase()).toContain('dragons');
    }

    expect(result.authors.total).toBe(0);
  });

  it('applies genre and publication-year range filters to books', async () => {
    const res = await search({
      query: MARKER,
      filters: {
        genre: 'Fantasy',
        publicationYearFrom: 2010,
        publicationYearTo: 2020,
      },
    }).expect(200);

    expect(res.body.data.search.books.total).toBe(1);
    expect(res.body.data.search.books.items[0].title).toContain('Summer');
  });

  it('paginates each bucket', async () => {
    const res = await search({ query: MARKER, page: 1, limit: 2 }).expect(200);
    const { books } = res.body.data.search;

    expect(books.total).toBe(4);
    expect(books.items).toHaveLength(2);
    expect(books.totalPages).toBe(2);
    expect(books.hasNextPage).toBe(true);
  });

  it('rejects invalid pagination input (limit > 100)', async () => {
    const res = await search({ query: MARKER, limit: 999 }).expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.data).toBeNull();
  });

  it('caches results in Redis and serves subsequent calls from cache', async () => {
    await search({ query: MARKER }).expect(200);

    const keys = await redis.keys('search:*');
    expect(keys.length).toBeGreaterThan(0);

    await redis.set(
      keys[0],
      JSON.stringify({
        books: {
          items: [],
          total: 999,
          page: 1,
          limit: 20,
          totalPages: 1,
          hasNextPage: false,
        },
        authors: {
          items: [],
          total: 0,
          page: 1,
          limit: 20,
          totalPages: 0,
          hasNextPage: false,
        },
      }),
    );

    const res = await search({ query: MARKER }).expect(200);
    expect(res.body.data.search.books.total).toBe(999);
  });
});
