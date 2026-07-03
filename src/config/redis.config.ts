import { Provider } from '@nestjs/common';
import { Redis } from 'ioredis';

import { REDIS_CLIENT } from '../redis/redis.constants';
import { AppConfigService } from './config.service';

export const redisClientProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [AppConfigService],
  useFactory: (config: AppConfigService): Redis =>
    new Redis({
      host: config.redisHost,
      port: config.redisPort,
      lazyConnect: false,
      maxRetriesPerRequest: 1,
    }),
};
