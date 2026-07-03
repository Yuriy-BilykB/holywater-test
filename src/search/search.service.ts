import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import { Author } from '../author/author.entity';
import { Book } from '../book/book.entity';
import { AppConfigService } from '../config/config.service';
import { CacheService } from '../redis/cache.service';
import { SearchInput } from './dto/search.input';
import { IPaginated } from './models/paginated.model';
import {
  PaginatedAuthors,
  PaginatedBooks,
  SearchResult,
} from './models/search-result.model';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
    private readonly cacheService: CacheService,
    private readonly config: AppConfigService,
  ) {}

  async search(input: SearchInput): Promise<SearchResult> {
    const cacheKey = this.buildSearchCacheKey(input);

    const cached = await this.cacheService.get<SearchResult>(cacheKey);
    if (cached) {
      return cached;
    }

    const words = this.parseSearchWords(input.query);

    const [books, authors] = await Promise.all([
      this.searchBooks(input, words),
      this.searchAuthors(input, words),
    ]);

    const result: SearchResult = { books, authors };
    await this.cacheService.set(cacheKey, result, this.config.searchCacheTtl);

    return result;
  }

  private async searchBooks(
    input: SearchInput,
    words: string[],
  ): Promise<PaginatedBooks> {
    const { filters, page, limit } = input;

    const queryBuilder = this.bookRepository
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.author', 'author');

    this.applyWordMatches(queryBuilder, words, [
      'book.title',
      'book.description',
      'author.name',
    ]);

    const { genre, publicationYearFrom, publicationYearTo } = filters ?? {};

    if (genre) {
      queryBuilder.andWhere('book.genre = :genre', { genre });
    }
    if (publicationYearFrom !== undefined) {
      queryBuilder.andWhere('book.publicationYear >= :yearFrom', {
        yearFrom: publicationYearFrom,
      });
    }
    if (publicationYearTo !== undefined) {
      queryBuilder.andWhere('book.publicationYear <= :yearTo', {
        yearTo: publicationYearTo,
      });
    }

    queryBuilder
      .orderBy('book.title', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();
    return this.paginate(items, total, page, limit);
  }

  private async searchAuthors(
    input: SearchInput,
    words: string[],
  ): Promise<PaginatedAuthors> {
    const { page, limit } = input;

    const queryBuilder = this.authorRepository.createQueryBuilder('author');

    this.applyWordMatches(queryBuilder, words, ['author.name', 'author.bio']);

    queryBuilder
      .orderBy('author.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();
    return this.paginate(items, total, page, limit);
  }

  private parseSearchWords(query?: string): string[] {
    return query?.trim().split(/\s+/).filter(Boolean) ?? [];
  }

  private applyWordMatches<T extends object>(
    queryBuilder: SelectQueryBuilder<T>,
    words: string[],
    columns: string[],
  ): void {
    words.forEach((word, index) => {
      const param = `word${index}`;
      const condition = columns
        .map((column) => `${column} ILIKE :${param}`)
        .join(' OR ');
      queryBuilder.andWhere(`(${condition})`, { [param]: `%${word}%` });
    });
  }

  private paginate<T>(
    items: T[],
    total: number,
    page: number,
    limit: number,
  ): IPaginated<T> {
    const totalPages = Math.ceil(total / limit);
    return {
      items,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
    };
  }

  private buildSearchCacheKey(input: SearchInput): string {
    const normalized = {
      query: input.query?.trim().toLowerCase() ?? '',
      genre: input.filters?.genre ?? null,
      yearFrom: input.filters?.publicationYearFrom ?? null,
      yearTo: input.filters?.publicationYearTo ?? null,
      page: input.page,
      limit: input.limit,
    };

    return `search:${JSON.stringify(normalized)}`;
  }
}
