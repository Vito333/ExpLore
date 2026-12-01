import type { Poi } from './types';

interface ContentIndex {
  version: number;
  pois: Array<{ id: string; file: string }>;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return (await res.json()) as T;
}

export async function loadAllPois(): Promise<Poi[]> {
  const index = await fetchJson<ContentIndex>('/content/index.json');
  return Promise.all(index.pois.map((entry) => fetchJson<Poi>(`/content/${entry.file}`)));
}
