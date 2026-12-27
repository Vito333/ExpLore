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

interface ChallengesContent {
  challenges?: Array<{
    id: string;
    i18n?: Partial<Record<Lang, ChallengeTexts>>;
  }>;
}

const FALLBACK_TEXTS: Record<Lang, Record<string, ChallengeTexts>> = {
  it: {},
  en: {},
};

export async function loadChallengeTexts(
  lang: Lang
): Promise<Record<string, ChallengeTexts>> {
  try {
    const res = await fetch('/content/challenges.json');

    if (!res.ok) {
      return FALLBACK_TEXTS[lang] ?? {};
    }

    const content = (await res.json()) as ChallengesContent;

    return Object.fromEntries(
      (content.challenges ?? []).flatMap((challenge) => {
        const texts = challenge.i18n?.[lang];

        return texts
          ? [[challenge.id, texts] as const]
          : [];
      })
    );
  } catch {
    return FALLBACK_TEXTS[lang] ?? {};
  }
}