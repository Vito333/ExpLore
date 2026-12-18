import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import challengesData from '../../../../content/challenges.json';
import i18n from '../i18n';
import { loadTeamChallenges } from '../offline/api';
import type { Me } from '../offline/protocol';

type TeamChallenge = NonNullable<Me['teamChallenges']>[number];

const titleById = new Map(
  challengesData.challenges.map((ch) => [ch.id, ch.i18n]),
);

function getChallengeTitle(id: string): string {
  const entry = titleById.get(id);
  if (!entry) return id;
  const lang = i18n.language.startsWith('it') ? 'it' : 'en';
  return entry[lang]?.title ?? entry.it?.title ?? entry.en?.title ?? id;
}

export function TeamChallengeCard() {
  const { t } = useTranslation();
  const [challenges, setChallenges] = useState<TeamChallenge[]>([]);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    void loadTeamChallenges().then((res) => {
      setChallenges(res.data);
      setStale(res.stale);
    });
  }, []);

  if (challenges.length === 0) return null;

  return (
    <section>
      <h3>{t('teamChallenge.title')}</h3>
      {stale && <p>{t('teamChallenge.stale')}</p>}
      <ul>
        {challenges.map((c) => {
          const pct = c.target > 0 ? Math.min(100, Math.round((c.visited / c.target) * 100)) : 0;
          return (
            <li key={c.id}>
              <div>
                <strong>{getChallengeTitle(c.id)}</strong>
                {c.done && <span> — {t('teamChallenge.completed')}</span>}
              </div>
              <div style={{ background: '#eee', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: '#2b7a78' }} />
              </div>
              <small>{t('teamChallenge.progress', { visited: c.visited, target: c.target })}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
