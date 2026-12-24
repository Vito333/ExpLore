import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { OutboxCommand } from '@explore/shared';

export interface KeyValue {
  key: string;
  value: unknown;
}

class ExploreDB extends Dexie {
  declare outbox: Table<OutboxCommand, number>; // coda, chiave: seq
  declare meta: Table<KeyValue, string>; // deviceId, token, punti ufficiali ecc...
  declare progress: Table<KeyValue, string>; // avanzamento per luogo

  constructor() {
    super('explore');
    this.version(1).stores({ outbox: 'seq', meta: 'key', progress: 'key' });
  }
}

export const db = new ExploreDB();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
