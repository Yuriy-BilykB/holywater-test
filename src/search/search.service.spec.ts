import { Repository } from 'typeorm';

import { Author } from '../author/author.entity';
import { BookGenre } from '../book/book-genre.enum';
import { Book } from '../book/book.entity';
import { AppConfigService } from '../config/config.service';
import { CacheService } from '../redis/cache.service';
import { SearchInput } from './dto/search.input';
import { SearchResult } from './models/search-result.model';
import { SearchService } from './search.service';

function createQueryBuilderMock(result: [unknown[], number]) {
  return {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue(result),
  };
}

const CACHE_TTL = 60;

function baseInput(overrides: Partial<SearchInput> = {}): SearchInput {
  return { page: 1, limit: 20, ...overrides };
}

describe('SearchService', () => {
  let service: SearchService;
  let bookQb: ReturnType<typeof createQueryBuilderMock>;
  let authorQb: ReturnType<typeof createQueryBuilderMock>;
  let cacheService: jest.Mocked<Pick<CacheService, 'get' | 'set'>>;

  function build(
    bookResult: [Book[], number] = [[], 0],
    authorResult: [Author[], number] = [[], 0],
  ) {
    bookQb = createQueryBuilderMock(bookResult);
    authorQb = createQueryBuilderMock(authorResult);

    const bookRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(bookQb),
    } as unknown as Repository<Book>;
    const authorRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(authorQb),
    } as unknown as Repository<Author>;

    cacheService = { get: jest.fn(), set: jest.fn() } as never;
    const config = { searchCacheTtl: CACHE_TTL } as AppConfigService;

    service = new SearchService(
      bookRepository,
      authorRepository,
      cacheService as never,
      config,
    );
  }

  describe('caching', () => {
    it('returns the cached result without touching the database on a hit', async () => {
      build();
      const cached = { books: {}, authors: {} } as SearchResult;
      cacheService.get.mockResolvedValue(cached);

      const result = await service.search(baseInput({ query: 'cached' }));

      expect(result).toBe(cached);
      expect(bookQb.getManyAndCount).not.toHaveBeenCalled();
      expect(authorQb.getManyAndCount).not.toHaveBeenCalled();
      expect(cacheService.set).not.toHaveBeenCalled();
    });

    it('queries both entities and caches the result on a miss', async () => {
      build([[{ title: 'A' } as Book], 1], [[{ name: 'B' } as Author], 1]);
      cacheService.get.mockResolvedValue(null);

      const result = await service.search(baseInput({ query: 'fresh' }));

      expect(bookQb.getManyAndCount).toHaveBeenCalledTimes(1);
      expect(authorQb.getManyAndCount).toHaveBeenCalledTimes(1);
      expect(cacheService.set).toHaveBeenCalledWith(
        expect.stringContaining('search:'),
        result,
        CACHE_TTL,
      );
      expect(result.books.total).toBe(1);
      expect(result.authors.total).toBe(1);
    });

    it('builds a deterministic, normalized cache key', async () => {
      build();
      cacheService.get.mockResolvedValue(null);

      await service.search(
        baseInput({
          query: '  HeLLo  ',
          filters: { genre: BookGenre.Fiction, publicationYearFrom: 2000 },
          page: 2,
          limit: 10,
        }),
      );

      const key = cacheService.set.mock.calls[0][0];
      expect(key).toContain('"query":"hello"');
      expect(key).toContain('"genre":"Fiction"');
      expect(key).toContain('"yearFrom":2000');
      expect(key).toContain('"page":2');
      expect(key).toContain('"limit":10');
    });
  });

  describe('book query building', () => {
    beforeEach(() => {
      build();
      cacheService.get.mockResolvedValue(null);
    });

    it('matches each word against title, description and author name', async () => {
      await service.search(baseInput({ query: 'harry potter' }));

      expect(bookQb.andWhere).toHaveBeenCalledTimes(2);
      const [firstSql, firstParams] = bookQb.andWhere.mock.calls[0];
      expect(firstSql).toContain('ILIKE');
      expect(firstSql).toContain('book.title');
      expect(firstSql).toContain('book.description');
      expect(firstSql).toContain('author.name');
      expect(firstParams).toEqual({ word0: '%harry%' });
      expect(bookQb.andWhere.mock.calls[1][1]).toEqual({ word1: '%potter%' });
    });

    it('adds no text clauses when the query is empty', async () => {
      await service.search(baseInput({ query: '   ' }));
      expect(bookQb.andWhere).not.toHaveBeenCalled();
    });

    it('applies genre and publication-year range filters to books only', async () => {
      await service.search(
        baseInput({
          filters: {
            genre: BookGenre.Horror,
            publicationYearFrom: 2000,
            publicationYearTo: 2010,
          },
        }),
      );

      expect(bookQb.andWhere.mock.calls).toEqual(
        expect.arrayContaining([
          ['book.genre = :genre', { genre: BookGenre.Horror }],
          ['book.publicationYear >= :yearFrom', { yearFrom: 2000 }],
          ['book.publicationYear <= :yearTo', { yearTo: 2010 }],
        ]),
      );

      expect(authorQb.andWhere).not.toHaveBeenCalled();
    });

    it('paginates books with skip/take and orders by title', async () => {
      await service.search(baseInput({ page: 3, limit: 10 }));

      expect(bookQb.orderBy).toHaveBeenCalledWith('book.title', 'ASC');
      expect(bookQb.skip).toHaveBeenCalledWith(20);
      expect(bookQb.take).toHaveBeenCalledWith(10);
    });
  });

  describe('author query building', () => {
    beforeEach(() => {
      build();
      cacheService.get.mockResolvedValue(null);
    });

    it('matches each word against author name and bio', async () => {
      await service.search(baseInput({ query: 'jane' }));

      expect(authorQb.andWhere).toHaveBeenCalledTimes(1);
      const [sql, params] = authorQb.andWhere.mock.calls[0];
      expect(sql).toContain('author.name');
      expect(sql).toContain('author.bio');
      expect(params).toEqual({ word0: '%jane%' });
    });
  });

  describe('pagination math', () => {
    it('computes totalPages and hasNextPage per bucket', async () => {
      build([[], 25], [[], 5]);
      cacheService.get.mockResolvedValue(null);

      const result = await service.search(baseInput({ page: 2, limit: 10 }));

      expect(result.books.totalPages).toBe(3);
      expect(result.books.hasNextPage).toBe(true);
      expect(result.authors.totalPages).toBe(1);
      expect(result.authors.hasNextPage).toBe(false);
    });
  });
});
