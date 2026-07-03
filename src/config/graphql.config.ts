import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GqlModuleAsyncOptions } from '@nestjs/graphql';
import { join } from 'node:path';

import { AppConfigService } from './config.service';

export const graphqlConfig: GqlModuleAsyncOptions<ApolloDriverConfig> = {
  driver: ApolloDriver,
  inject: [AppConfigService],
  useFactory: (config: AppConfigService): ApolloDriverConfig => ({
    autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
    sortSchema: true,
    playground: config.isDevelopment,
    introspection: config.isDevelopment,

    context: ({ req, res }: { req: unknown; res: unknown }) => ({ req, res }),
  }),
};
