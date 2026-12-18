import type { OutboxCommand, Position } from '@explore/shared';
import { db } from './db';
import { flushOutbox } from './flush';
import { enqueue } from './outbox';

export type SyncStatus = 'idle' | 'offline' | 'no-session' | 'error' | 'ok';

let running = false;
let attempt = 0;
let timer: number | undefined;
let started = false;

export async function syncNow(): Promise<SyncStatus> {
  if (running) return 'idle';
  if (!navigator.onLine) return 'offline';
  running = true;
  try {
    return await flushOutbox();
  } catch {
    return 'error'; // rete caduta a metà: i comandi restano in coda
  } finally {
    running = false;
  }
}

export function scheduleSync(delayMs = 0): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    void (async () => {
      const status = await syncNow();
      if (status === 'no-session') {
        // il token non c'è o non vale più (dopo un cambio lato server): si torna alla schermata di accesso
        await db.meta.delete('token');
        window.dispatchEvent(new Event('explore:no-session'));
        return;
      }
      if (status === 'error') {
        attempt += 1;
        scheduleSync(Math.min(60_000, 2_000 * 2 ** attempt)); // attesa crescente
        return;
      }
      attempt = 0;
      if (status === 'ok' && (await db.outbox.count()) > 0) scheduleSync(0);
    })();
  }, delayMs);
}

export function startSyncTriggers(): void {
  if (started) return;
  started = true;
  window.addEventListener('online', () => scheduleSync());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleSync();
  });
  scheduleSync();
}

// Chiede al browser di inviare la coda anche ad app chiusa (solo Chrome per Android).
// Non si aspetta: senza service worker (sviluppo) "ready" non si risolve mai.
async function registerBackgroundSync(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg && 'sync' in reg) {
      await (
        reg as ServiceWorkerRegistration & { sync: { register(tag: string): Promise<void> } }
      ).sync.register('explore-sync');
    }
  } catch {
    /* non supportato: resta il ripiego (online, primo piano, dopo ogni azione) */
  }
}

// Salva un'azione nella coda e prova subito a inviarla
export async function recordAction(
  type: OutboxCommand['type'],
  payload: Record<string, unknown>,
  position?: Position,
): Promise<void> {
  await enqueue(type, payload, position);
  void registerBackgroundSync();
  scheduleSync();
}