import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deleteAccount, logout } from '../offline/api';
import { db, getMeta } from '../offline/db';

export default function Profile({ provisional }: { provisional: number }) {
  const { t, i18n } = useTranslation();
  const [official, setOfficial] = useState(0);
  const [pending, setPending] = useState(0);
  const [rejections, setRejections] = useState<string[]>([]);
  const [nickname, setNickname] = useState('');
  const [team, setTeam] = useState('');

  useEffect(() => {
    const load = async () => {
      setOfficial((await getMeta<number>('totalPoints')) ?? 0);
      setPending(await db.outbox.count());
      setRejections((await getMeta<string[]>('rejections')) ?? []);
      setNickname((await getMeta<string>('nickname')) ?? '');
      setTeam((await getMeta<string>('team')) ?? '');
    };
    void load();
    const id = window.setInterval(() => void load(), 2000);
    return () => window.clearInterval(id);
  }, []);

  async function remove() {
    if (!window.confirm(t('profile.deleteConfirm'))) return;
    await deleteAccount();
    window.location.reload();
  }

  async function exit() {
    if (await logout(() => window.confirm(t('auth.logoutPending')))) window.location.reload();
  }

  const lang = i18n.language.startsWith('it') ? 'it' : 'en';

  return (
    <section className="poi">
      <h2>{t('profile.title')}</h2>

      <div className="card">
        <div className="profile-head">
          <span className="avatar" aria-hidden="true">
            {(nickname || '?').charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{nickname}</strong>
            {team && <p className="source">{team}</p>}
          </div>
        </div>
        <div className="stats">
          <div className="stat">
            <strong>{provisional}</strong>
            <span>{t('points.provisional')}</span>
          </div>
          <div className="stat">
            <strong>{official}</strong>
            <span>{t('points.official')}</span>
          </div>
          <div className="stat">
            <strong>{pending}</strong>
            <span>{t('pending')}</span>
          </div>
        </div>
        {rejections.length > 0 && <pre className="rejections">{rejections.join('\n')}</pre>}
      </div>

      <div className="card">
        <h3>{t('profile.language')}</h3>
        <div className="seg">
          <button aria-pressed={lang === 'it'} onClick={() => void i18n.changeLanguage('it')}>
            IT
          </button>
          <button aria-pressed={lang === 'en'} onClick={() => void i18n.changeLanguage('en')}>
            EN
          </button>
        </div>
      </div>

      <div className="card">
        <h3>{t('profile.account')}</h3>
        <button onClick={() => void exit()}>{t('auth.logout')}</button>
        <button className="btn-danger" onClick={() => void remove()}>
          {t('profile.delete')}
        </button>
      </div>
    </section>
  );
}
