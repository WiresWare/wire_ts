import { beforeEach, describe, expect, test } from 'vitest';

import {
  Wire,
  WireCommandWithRequiredData,
  WireDatabaseService,
  WireWithDatabase,
  WireWithWireData,
} from '../src/index';

class TestDatabaseService extends WireDatabaseService {
  private readonly storage = new Map<string, any>();

  async init(): Promise<boolean> {
    return true;
  }
  async exist(key: string): Promise<boolean> {
    return this.storage.has(key);
  }
  async retrieve(key: string): Promise<any> {
    return this.storage.get(key);
  }
  async save(key: string, data: any): Promise<void> {
    this.storage.set(key, data);
  }
  async delete(key: string): Promise<void> {
    this.storage.delete(key);
  }
}

describe('14. Utilities', () => {
  beforeEach(async () => {
    await Wire.purge(true);
  });

  test('14.1 Missing data rejects with a typed error', async () => {
    const data = new WireWithWireData<number>();

    await expect(data.get('missing_key')).rejects.toThrow(Error);
    await expect(data.get('missing_key')).rejects.toThrow('Error: missing data on key - missing_key');
  });

  test('14.2 update refreshes with the supplied value', async () => {
    const data = new WireWithWireData<number>();
    const received: Array<number | null | undefined> = [];
    Wire.data<number>('utility_update').subscribe((value) => {
      received.push(value);
    });

    await data.update('utility_update', 1);
    await data.update('utility_update', null as any);

    expect(received).toEqual([1, null]);
  });

  test('14.3 Database service implementations are asynchronous', async () => {
    const service = new TestDatabaseService();

    expect(await service.exist('key')).toBe(false);
    await service.save('key', 'value');
    expect(await service.exist('key')).toBe(true);
    expect(await service.retrieve('key')).toBe('value');
    await service.delete('key');
    expect(await service.exist('key')).toBe(false);
  });

  test('14.4 WireWithDatabase stringifies values and deletes only existing keys', async () => {
    const service = new TestDatabaseService();
    const database = new WireWithDatabase(service);

    await database.persist('object', { a: 1 });
    expect(await service.retrieve('object')).toBe('{"a":1}');
    await database.delete('object');
    expect(await service.retrieve('object')).toBeUndefined();
    await expect(database.delete('absent')).resolves.toBeUndefined();
  });

  test('14.5 whenReady resolves for available keys and rejects for missing ones', async () => {
    Wire.data<number>('ready_key', 7);
    class ReadyCommand extends WireCommandWithRequiredData<number> {}

    const ready = new ReadyCommand(['ready_key']);
    expect((await ready.whenReady).get('ready_key')).toBe(7);

    const missing = new ReadyCommand(['absent_key']);
    await expect(missing.whenReady).rejects.toThrow('Error: missing data on key - absent_key');
  });
});
