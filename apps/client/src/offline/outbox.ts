import type { OutboxCommand, Position } from '@explore/shared';
import { db } from './db';

export async function getDeviceId(): Promise<string> {
  return db.transaction('rw', db.meta, async () => {
    const row = await db.meta.get('deviceId');
    if (row) return row.value as string;
    const id = crypto.randomUUID();
    await db.meta.put({ key: 'deviceId', value: id });
    return id;
  });
}

// Aggiunge un comando numerato alla coda. Numero e inserimento sono atomici.
export async function enqueue(
  type: OutboxCommand['type'],
  payload: Record<string, unknown>,
  position?: Position,
): Promise<void> {
  const deviceId = await getDeviceId();
  await db.transaction('rw', db.meta, db.outbox, async () => {
    const row = await db.meta.get('nextSeq');
    const seq = (row?.value as number | undefined) ?? 0;
    await db.outbox.add({
      deviceId,
      seq,
      type,
      payload,
      position,
      createdAt: new Date().toISOString(),
    });
    await db.meta.put({ key: 'nextSeq', value: seq + 1 });
  });
}
