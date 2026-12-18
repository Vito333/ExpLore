import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { login, recover, register } from '../offline/api';
import type { Lang } from '../content/types';

interface Legal {
  title: string;
  paragraphs: string[];
  consentLabel: string;
}

type Mode = 'login' | 'register' | 'recover';

function downloadTxt(code: string) {
  const url = URL.createObjectURL(new Blob([`ExpLore - codice di recupero: ${code}\n`], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'explore-codice-recupero.txt';
  a.click();
  URL.revokeObjectURL(url);
}

export default function Onboarding({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('login');
  const [legal, setLegal] = useState<Legal | null>(null);
  const [nickname, setNickname] = useState('');
  const [team, setTeam] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState(''); // codice di recupero digitato (modalità "recupera")
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null); // codice da mostrare dopo registrazione o recupero
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/content/legal/privacy.json')
      .then((r) => r.json() as Promise<Record<Lang, Legal>>)
      .then((j) => setLegal(j[lang]))
      .catch(() => setLegal(null));
  }, [lang]);

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
    setPassword('');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const opts = { confirmSwitch: () => window.confirm(t('auth.switchUserConfirm')) };
    try {
      if (mode === 'register') {
        setNewCode(await register(nickname.trim(), team.trim(), password, opts));
      } else if (mode === 'login') {
        await login(nickname.trim(), password, opts);
        onDone();
      } else {
        setNewCode(await recover(nickname.trim(), code.trim(), password, opts));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic');
    } finally {
      setBusy(false);
    }
  }

  // Dopo registrazione o recupero: il codice si mostra una sola volta
  if (newCode !== null) {
    return (
      <div style={{ display: 'grid', gap: 12, padding: 16 }}>
        <h1>{t('auth.recoveryTitle')}</h1>
        <p>{t('auth.recoveryText')}</p>
        <code style={{ fontSize: 22 }}>{newCode}</code>
        <button type="button" onClick={() => void navigator.clipboard.writeText(newCode)}>
          {t('auth.copy')}
        </button>
        <button type="button" onClick={() => downloadTxt(newCode)}>
          {t('auth.download')}
        </button>
        <label>
          <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> {t('auth.saved')}
        </label>
        <button type="button" disabled={!saved} onClick={onDone}>
          {t('auth.continue')}
        </button>
      </div>
    );
  }

  const valid =
    nickname.trim().length >= 2 &&
    password.length >= (mode === 'login' ? 1 : 8) &&
    (mode !== 'register' || (consent && team.trim().length >= 2)) &&
    (mode !== 'recover' || code.trim().length >= 8);

  const title = mode === 'register' ? (legal?.title ?? t('consent.title')) : t(`auth.${mode}`);

  return (
    <form onSubmit={(e) => void submit(e)} style={{ display: 'grid', gap: 12, padding: 16 }}>
      <h1>{title}</h1>

      {mode === 'register' &&
        (legal ? legal.paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>{t('consent.fallback')}</p>)}

      <input
        placeholder={t('consent.nickname')}
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        maxLength={30}
        autoComplete="username"
      />

      {mode === 'register' && (
        <input
          placeholder={t('consent.team')}
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          maxLength={30}
        />
      )}

      {mode === 'recover' && (
        <input
          placeholder={t('auth.recoveryCodeField')}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={40}
          autoComplete="off"
        />
      )}

      <input
        type="password"
        placeholder={t(
          mode === 'login' ? 'auth.passwordLogin' : mode === 'recover' ? 'auth.newPassword' : 'auth.password',
        )}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        maxLength={100}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />

      {mode === 'register' && (
        <label>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{' '}
          {legal?.consentLabel ?? t('consent.fallback')}
        </label>
      )}

      {error && (
        <p style={{ color: 'crimson' }}>{t(`auth.error.${error}`, { defaultValue: t('auth.error.generic') })}</p>
      )}

      <button type="submit" disabled={!valid || busy}>
        {mode === 'register' ? t('consent.start') : t(`auth.${mode}`)}
      </button>

      {mode !== 'login' && (
        <button type="button" onClick={() => switchMode('login')}>
          {t('auth.haveAccount')}
        </button>
      )}
      {mode !== 'register' && (
        <button type="button" onClick={() => switchMode('register')}>
          {t('auth.noAccount')}
        </button>
      )}
      {mode === 'login' && (
        <button type="button" onClick={() => switchMode('recover')}>
          {t('auth.forgot')}
        </button>
      )}
    </form>
  );
}