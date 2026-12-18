import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadLeaderboard } from '../offline/api';
import type { Leaderboard } from '../offline/api';
import { TeamChallengeCard } from './TeamChallengeCard';

export default function Ranking() {
  const { t } = useTranslation();
  const [data, setData] = useState<Leaderboard | null>(null);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    void loadLeaderboard().then((r) => {
      setData(r.data);
      setStale(r.stale);
    });
  }, []);

  return (
    <section>
      {stale && <p>{t('ranking.stale')}</p>}
      <ol>
        {data?.teams.map((x) => (
          <li key={x.name}>
            {x.name}: {x.points}
          </li>
        ))}
      </ol>
      <TeamChallengeCard />
    </section>
  );
}
