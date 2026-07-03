import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { throttlerConfig } from '../config/throttler.config';
import { GqlThrottlerGuard } from './gql-throttler.guard';

@Module({
  imports: [ThrottlerModule.forRootAsync(throttlerConfig)],
  providers: [
    {
      provide: APP_GUARD,
      useClass: GqlThrottlerGuard,
    },
  ],
})
export class RateLimitModule {}
