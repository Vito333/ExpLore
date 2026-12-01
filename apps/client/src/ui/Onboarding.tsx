import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { register } from '../offline/api';
import type { Lang } from '../content/types';

interface Legal {
  title: string;
  paragraphs: string[];
  consentLabel: string;
}

export default function Onboarding({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const { t } = useTranslation();
  const [legal, setLegal] = useState<Legal | null>(null);
  const [nickname, setNickname] = useState('');
  const [team, setTeam] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/content/legal/privacy.json')
      .then((r) => r.json() as Promise<Record<Lang, Legal>>)
      .then((j) => setLegal(j[lang]))
      .catch(() => setLegal(null));
  }, [lang]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      await register(nickname.trim(), team.trim());
      onDone();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const valid = consent && nickname.trim().length >= 2 && team.trim().length >= 2;

  return (
    <form onSubmit={(e) => void submit(e)} style={{ display: 'grid', gap: 12, padding: 16 }}>
      <h1>{legal?.title ?? t('consent.title')}</h1>
      {legal ? legal.paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>{t('consent.fallback')}</p>}
      <input placeholder={t('consent.nickname')} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} />
      <input placeholder={t('consent.team')} value={team} onChange={(e) => setTeam(e.target.value)} maxLength={30} />
      <label>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{' '}
        {legal?.consentLabel ?? t('consent.fallback')}
      </label>
      {error && <p style={{ color: 'crimson' }}>{t('consent.error')}</p>}
      <button type="submit" disabled={!valid || busy}>{t('consent.start')}</button>
    </form>
  );
}
