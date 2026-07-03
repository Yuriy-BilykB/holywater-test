import { Logger } from '@nestjs/common';

import { CacheService } from './cache.service';

describe('CacheService', () => {
  let client: { get: jest.Mock; set: jest.Mock };
  let service: CacheService;

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  beforeEach(() => {
    client = { get: jest.fn(), set: jest.fn() };
    service = new CacheService(client as never);
  });

  describe('get', () => {
    it('returns the parsed value on a hit', async () => {
      client.get.mockResolvedValue(JSON.stringify({ total: 5 }));

      await expect(service.get('key')).resolves.toEqual({ total: 5 });
      expect(client.get).toHaveBeenCalledWith('key');
    });

    it('returns null on a miss', async () => {
      client.get.mockResolvedValue(null);

      await expect(service.get('key')).resolves.toBeNull();
    });

    it('returns null and does not throw when Redis fails', async () => {
      client.get.mockRejectedValue(new Error('redis down'));

      await expect(service.get('key')).resolves.toBeNull();
    });
  });

  describe('set', () => {
    it('stores the value with an EX ttl when ttl > 0', async () => {
      client.set.mockResolvedValue('OK');

      await service.set('key', { total: 5 }, 60);

      expect(client.set).toHaveBeenCalledWith(
        'key',
        JSON.stringify({ total: 5 }),
        'EX',
        60,
      );
    });

    it('stores the value without a ttl when ttl is 0', async () => {
      client.set.mockResolvedValue('OK');

      await service.set('key', { total: 5 }, 0);

      expect(client.set).toHaveBeenCalledWith(
        'key',
        JSON.stringify({ total: 5 }),
      );
    });

    it('does not throw when Redis fails', async () => {
      client.set.mockRejectedValue(new Error('redis down'));

      await expect(service.set('key', {}, 60)).resolves.toBeUndefined();
    });
  });
});
