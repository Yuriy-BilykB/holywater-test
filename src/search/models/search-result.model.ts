import { Field, ObjectType } from '@nestjs/graphql';

import { Author } from '../../author/author.entity';
import { Book } from '../../book/book.entity';
import { Paginated } from './paginated.model';

@ObjectType()
export class PaginatedBooks extends Paginated(Book) {}

@ObjectType()
export class PaginatedAuthors extends Paginated(Author) {}

@ObjectType()
export class SearchResult {
  @Field(() => PaginatedBooks)
  books: PaginatedBooks;

  @Field(() => PaginatedAuthors)
  authors: PaginatedAuthors;
}
