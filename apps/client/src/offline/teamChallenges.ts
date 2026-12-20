import type { Lang } from '../content/types';

export interface TeamChallenge {
  id: string;
  visited: number;
  target: number;
  done: boolean;
}

export interface ChallengeTexts {
  title: string;
  description?: string;
}

export interface TeamChallengesResult {
  data: TeamChallenge[];
  stale: boolean;
}

const FALLBACK_TEXTS: Record<Lang, Record<string, ChallengeTexts>> = {
  it: {},
  en: {},
};

export async function loadTeamChallenges(): Promise<TeamChallengesResult> {
  try {
    const res = await fetch('/api/team-challenges');
    if (!res.ok) {
      return { data: [], stale: false };
    }
    const json = (await res.json()) as { data?: TeamChallenge[]; stale?: boolean };
    return {
      data: Array.isArray(json.data) ? json.data : [],
      stale: Boolean(json.stale),
    };
  } catch {
    return { data: [], stale: false };
  }
}

export async function loadChallengeTexts(lang: Lang): Promise<Record<string, ChallengeTexts>> {
  try {
    const res = await fetch(`/api/team-challenges/texts?lang=${encodeURIComponent(lang)}`);
    if (!res.ok) {
      return FALLBACK_TEXTS[lang] ?? {};
    }
    const data = (await res.json()) as Record<string, ChallengeTexts>;
    return data && typeof data === 'object' ? data : FALLBACK_TEXTS[lang] ?? {};
  } catch {
    return FALLBACK_TEXTS[lang] ?? {};
  }
}
