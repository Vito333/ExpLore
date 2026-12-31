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

function downloadTxt(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([`${text}\n`], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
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
  const [showPassword, setShowPassword] = useState(false);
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
    setShowPassword(false);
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

  const hero = (
    <header className="hero">
      <span className="brand">ExpLore</span>
      <p>{t('app.tagline')}</p>
    </header>
  );

  // Dopo registrazione o recupero: il codice si mostra una sola volta
  if (newCode !== null) {
    return (
      <main className="auth">
        {hero}
        <section className="card auth-card">
          <h1>{t('auth.recoveryTitle')}</h1>
          <p>{t('auth.recoveryText')}</p>
          <code>{newCode}</code>
          <button type="button" onClick={() => void navigator.clipboard.writeText(newCode)}>
            {t('auth.copy')}
          </button>
          <button type="button" onClick={() => downloadTxt(t('auth.fileText', { code: newCode }), t('auth.fileName'))}>
            {t('auth.download')}
          </button>
          <label className="check">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
            <span>{t('auth.saved')}</span>
          </label>
          <button type="button" className="btn-primary" disabled={!saved} onClick={onDone}>
            {t('auth.continue')}
          </button>
        </section>
      </main>
    );
  }

  const valid =
    nickname.trim().length >= 2 &&
    password.length >= (mode === 'login' ? 1 : 8) &&
    (mode !== 'register' || (consent && team.trim().length >= 2)) &&
    (mode !== 'recover' || code.trim().length >= 8);

  const title = mode === 'register' ? (legal?.title ?? t('consent.title')) : t(`auth.${mode}`);

  return (
    <main className="auth">
      {hero}
      <section className="card auth-card">
        <h1>{title}</h1>

        {mode === 'register' &&
          (legal ? legal.paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>{t('consent.fallback')}</p>)}

        <form onSubmit={(e) => void submit(e)}>
          <label className="field">
            <span>{t('consent.nickname')}</span>
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} autoComplete="username" />
          </label>

          {mode === 'register' && (
            <label className="field">
              <span>{t('consent.team')}</span>
              <input value={team} onChange={(e) => setTeam(e.target.value)} maxLength={30} />
            </label>
          )}

          {mode === 'recover' && (
            <label className="field">
              <span>{t('auth.recoveryCodeField')}</span>
              <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} autoComplete="off" />
            </label>
          )}

          <div className="field">
            <label htmlFor="password">
              {t(mode === 'login' ? 'auth.passwordLogin' : mode === 'recover' ? 'auth.newPassword' : 'auth.password')}
            </label>
            <div className="password-row">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={100}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                aria-controls="password"
                aria-label={t(showPassword ? 'auth.hidePasswordLabel' : 'auth.showPasswordLabel')}
                onClick={() => setShowPassword((v) => !v)}
              >
                {t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <label className="check">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{legal?.consentLabel ?? t('consent.fallback')}</span>
            </label>
          )}

          {error && (
            <p className="notice notice-bad" role="alert">
              {t(`auth.error.${error}`, { defaultValue: t('auth.error.generic') })}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={!valid || busy}>
            {mode === 'register' ? t('consent.start') : t(`auth.${mode}`)}
          </button>
        </form>

        <div className="auth-links">
          {mode !== 'login' && (
            <button type="button" className="link" onClick={() => switchMode('login')}>
              {t('auth.haveAccount')}
            </button>
          )}
          {mode !== 'register' && (
            <button type="button" className="link" onClick={() => switchMode('register')}>
              {t('auth.noAccount')}
            </button>
          )}
          {mode === 'login' && (
            <button type="button" className="link" onClick={() => switchMode('recover')}>
              {t('auth.forgot')}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
