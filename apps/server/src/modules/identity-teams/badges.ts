// Badge del gioco (regole in docs/regole-gioco.md).
export interface BadgeInput {
  // motivi dei punti dell'utente: visit:<luogo>, story:<luogo>, quiz:<luogo>:<domanda>, mission:<id missione>
  reasons: string[];
  totalPois: number; // luoghi presenti nel database
  quizLength: (poiId: string) => number | null; // domande di un luogo (null se il luogo non esiste)
}

export function computeBadges({ reasons, totalPois, quizLength }: BadgeInput): string[] {
  const visits = reasons.filter((r) => r.startsWith('visit:')).length;
  const stories = reasons.filter((r) => r.startsWith('story:')).length;
  const missions = reasons.filter((r) => r.startsWith('mission:')).length;

  const correct = new Map<string, number>();
  for (const r of reasons) {
    const m = /^quiz:([^:]+):/.exec(r);
    if (m) correct.set(m[1], (correct.get(m[1]) ?? 0) + 1);
  }
  const expert = [...correct].some(([poi, n]) => {
    const len = quizLength(poi);
    return len !== null && len > 0 && n >= len;
  });

  const badges: string[] = [];
  if (visits >= 1) badges.push('first-step');
  if (stories >= 5) badges.push('curious');
  if (expert) badges.push('expert');
  if (missions >= 1) badges.push('mission-complete');
  if (missions >= 5) badges.push('explorer');
  if (totalPois > 0 && missions >= totalPois) badges.push('master-of-bari');
  return badges;
}
