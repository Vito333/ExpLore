export type Lang = 'it' | 'en';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PoiText {
  title: string;
  story: string;
  quiz: QuizQuestion[];
}

export interface Poi {
  id: string;
  version: number;
  geofence: { type: 'circle'; lat: number; lng: number; radiusMeters: number };
  source?: { name: string; url: string };
  i18n: Record<Lang, PoiText>;
  mission: { id: string; type?: string; steps: string[] };
}
