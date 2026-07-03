import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { configureApp } from './common/configure-app';
import { AppConfigService } from './config/config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  const config = app.get(AppConfigService);

  await app.listen(config.port);
}

void bootstrap();
