import { Module } from '@nestjs/common';
import { GraphQLModule as NestGraphQLModule } from '@nestjs/graphql';

import { graphqlConfig } from '../config/graphql.config';

@Module({
  imports: [NestGraphQLModule.forRootAsync(graphqlConfig)],
})
export class GraphqlModule {}
