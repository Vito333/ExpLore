import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lang } from '../content/types';
import { loadTeamChallenges } from '../offline/api';
import { loadChallengeTexts } from '../offline/teamChallenges';
import type { ChallengeTexts, TeamChallenge } from '../offline/teamChallenges';

export default function TeamChallengeCard() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('it') ? 'it' : 'en';
  const [items, setItems] = useState<TeamChallenge[]>([]);
  const [texts, setTexts] = useState<Record<string, ChallengeTexts>>({});
  const [stale, setStale] = useState(false);

  useEffect(() => {
    void loadTeamChallenges().then((r) => {
      setItems(r.data);
      setStale(r.stale);
    });
    void loadChallengeTexts(lang).then(setTexts);
  }, [lang]);

  if (items.length === 0) return null;

  return (
    <section className="poi" aria-label={t('teamChallenge.title')}>
      <h2>{t('teamChallenge.title')}</h2>
      {stale && <p className="notice">{t('teamChallenge.stale')}</p>}
      {items.map((c) => {
        const label = texts[c.id]?.title ?? t('teamChallenge.fallbackName');
        return (
          <article key={c.id} className="card">
            <div className="poi-head">
              <h3>{label}</h3>
              {c.done && <span className="chip chip-good">✓ {t('teamChallenge.completed')}</span>}
            </div>
            {texts[c.id]?.description && <p>{texts[c.id].description}</p>}
            <progress className="meter" max={c.target} value={Math.min(c.visited, c.target)} aria-label={label} />
            <p className="source">{t('teamChallenge.progress', { visited: c.visited, target: c.target })}</p>
          </article>
        );
      })}
    </section>
  );
}
