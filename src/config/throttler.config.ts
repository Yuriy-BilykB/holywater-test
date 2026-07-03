import { ThrottlerAsyncOptions } from '@nestjs/throttler';

import { AppConfigService } from './config.service';

export const throttlerConfig: ThrottlerAsyncOptions = {
  inject: [AppConfigService],
  useFactory: (config: AppConfigService) => ({
    throttlers: [
      {
        ttl: config.throttleTtl,
        limit: config.throttleLimit,
      },
    ],
  }),
};
