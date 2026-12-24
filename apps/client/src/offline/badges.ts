import { getMeta, setMeta } from './db';
import { MeSchema } from './protocol';

export async function loadBadges(): Promise<string[]> {
  try {
    const token = await getMeta<string>('token');
    const res = await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('bad-status');
    const me = MeSchema.parse(await res.json());
    await setMeta('badges', me.badges);
    return me.badges;
  } catch {
    return (await getMeta<string[]>('badges')) ?? [];
  }
}
