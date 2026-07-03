import { Module } from '@nestjs/common';

import { AuthorModule } from './author/author.module';
import { BookModule } from './book/book.module';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { GraphqlModule } from './graphql/graphql.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { RedisModule } from './redis/redis.module';
import { SearchModule } from './search/search.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    RedisModule,
    RateLimitModule,
    GraphqlModule,
    AuthorModule,
    BookModule,
    SearchModule,
  ],
})
export class AppModule {}
