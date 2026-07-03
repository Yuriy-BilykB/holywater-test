import { TypeOrmModuleAsyncOptions } from '@nestjs/typeorm';
import { join } from 'node:path';

import { AppConfigService } from './config.service';

export const typeOrmConfig: TypeOrmModuleAsyncOptions = {
  inject: [AppConfigService],
  useFactory: (config: AppConfigService) => ({
    type: 'postgres',
    host: config.dbHost,
    port: config.dbPort,
    username: config.dbUser,
    password: config.dbPassword,
    database: config.dbName,
    autoLoadEntities: true,
    synchronize: false,
    migrationsRun: true,
    migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
    logging: config.dbLogging,
    poolSize: config.dbPoolSize,
    maxQueryExecutionTime: 1000,
  }),
};
