import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadLeaderboard } from '../offline/api';
import type { Leaderboard } from '../offline/api';
import { getMeta } from '../offline/db';
import TeamChallengeCard from './TeamChallengeCard';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Ranking() {
  const { t } = useTranslation();
  const [data, setData] = useState<Leaderboard | null>(null);
  const [stale, setStale] = useState(false);
  const [myTeam, setMyTeam] = useState('');

  useEffect(() => {
    void loadLeaderboard().then((r) => {
      setData(r.data);
      setStale(r.stale);
    });
    void getMeta<string>('team').then((x) => setMyTeam(x ?? ''));
  }, []);

  const teams = data?.teams ?? [];

  return (
    <section className="poi">
      <h2>{t('ranking.title')}</h2>
      {stale && <p className="notice">{t('ranking.stale')}</p>}
      {teams.length === 0 ? (
        <p className="notice">{t('ranking.empty')}</p>
      ) : (
        <ol className="rank">
          {teams.map((x, i) => (
            <li key={x.name} className={x.name === myTeam ? 'me' : undefined}>
              <span className="rank-pos">{MEDALS[i] ?? i + 1}</span>
              <span className="rank-name">{x.name}</span>
              <span className="rank-points">
                {x.points} {t('ranking.points')}
              </span>
            </li>
          ))}
        </ol>
      )}
      <TeamChallengeCard />
    </section>
  );
}
