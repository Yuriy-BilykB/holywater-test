import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import 'dotenv/config';

export const localEnv = z.object({
  APP_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  DATABASE_HOST: z.string(),
  DATABASE_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DATABASE_USER: z.string(),
  DATABASE_PASSWORD: z.string(),
  DATABASE_NAME: z.string(),
  DATABASE_LOGGING: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  DATABASE_POOL_SIZE: z.coerce.number().int().min(1).default(10),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  SEARCH_CACHE_TTL: z.coerce.number().int().min(0).default(60),

  THROTTLE_TTL: z.coerce.number().int().min(1).default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),
});

export type LocalEnv = z.infer<typeof localEnv>;

@Injectable()
export class AppConfigService {
  static validate = (config: Record<string, unknown>): LocalEnv =>
    localEnv.parse(config);

  constructor(private readonly configService: ConfigService<LocalEnv, true>) {}

  get env(): string {
    return this.configService.get('APP_ENV');
  }

  get isDevelopment(): boolean {
    return this.env === 'development';
  }

  get port(): number {
    return this.configService.get('PORT');
  }

  get dbHost(): string {
    return this.configService.get('DATABASE_HOST');
  }

  get dbPort(): number {
    return this.configService.get('DATABASE_PORT');
  }

  get dbUser(): string {
    return this.configService.get('DATABASE_USER');
  }

  get dbPassword(): string {
    return this.configService.get('DATABASE_PASSWORD');
  }

  get dbName(): string {
    return this.configService.get('DATABASE_NAME');
  }

  get dbLogging(): boolean {
    return this.configService.get('DATABASE_LOGGING');
  }

  get dbPoolSize(): number {
    return this.configService.get('DATABASE_POOL_SIZE');
  }

  get redisHost(): string {
    return this.configService.get('REDIS_HOST');
  }

  get redisPort(): number {
    return this.configService.get('REDIS_PORT');
  }

  get searchCacheTtl(): number {
    return this.configService.get('SEARCH_CACHE_TTL');
  }

  get throttleTtl(): number {
    return this.configService.get('THROTTLE_TTL');
  }

  get throttleLimit(): number {
    return this.configService.get('THROTTLE_LIMIT');
  }
}
