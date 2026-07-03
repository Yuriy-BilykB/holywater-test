import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Author } from '../author/author.entity';
import { Book } from '../book/book.entity';
import { SearchResolver } from './search.resolver';
import { SearchService } from './search.service';

@Module({
  imports: [TypeOrmModule.forFeature([Book, Author])],
  providers: [SearchResolver, SearchService],
})
export class SearchModule {}
