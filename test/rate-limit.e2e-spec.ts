import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { AppConfigService } from '../src/config/config.service';

const LIMIT = 3;

const PING_QUERY = {
  query: `query($input: SearchInput!) { search(input: $input) { books { total } } }`,
  variables: { input: { query: 'rate-limit-probe' } },
};

describe('rate limiting (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    jest
      .spyOn(AppConfigService.prototype, 'throttleLimit', 'get')
      .mockReturnValue(LIMIT);
    jest
      .spyOn(AppConfigService.prototype, 'throttleTtl', 'get')
      .mockReturnValue(60000);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await app.close();
  });

  it('allows requests up to the limit and blocks the rest', async () => {
    const bodies: Array<Record<string, any>> = [];

    for (let i = 0; i < LIMIT + 2; i++) {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .send(PING_QUERY);
      bodies.push(res.body);
    }

    const okCount = bodies.filter((body) => body.data?.search).length;
    const throttled = bodies.filter((body) =>
      body.errors?.[0]?.message?.includes('Too Many Requests'),
    );

    expect(okCount).toBe(LIMIT);
    expect(throttled.length).toBe(2);
  });
});
