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

  function formatRejection(line: string): string {
    const match = /^#\d+:\s*(.+)$/.exec(line);
    if (!match) return t(`rejection.${line}`, { defaultValue: line });
    const reason = match[1].trim();
    const translated = t(`rejection.${reason}`, { defaultValue: reason });
    return line.replace(match[1], translated);
  }

  async function remove() {
    if (!window.confirm(t('profile.deleteConfirm'))) return;
    await deleteAccount();
    window.location.reload();
  }

  async function exit() {
    if (await logout(() => window.confirm(t('auth.logoutPending')))) window.location.reload();
  }

  return (
    <section style={{ display: 'grid', gap: 8 }}>
      {nickname && (
        <p>
          <strong>{nickname}</strong>
          {team ? ` Â· ${team}` : ''}
        </p>
      )}
      <p>{t('points.provisional')}: {provisional}</p>
      <p>{t('points.official')}: {official}</p>
      <p>{t('pending')}: {pending}</p>
      {rejections.length > 0 && <pre>{rejections.map(formatRejection).join('\n')}</pre>}
      <button onClick={() => void i18n.changeLanguage(i18n.language === 'it' ? 'en' : 'it')}>IT / EN</button>
      <button onClick={() => void exit()}>{t('auth.logout')}</button>
      <button onClick={() => void remove()}>{t('profile.delete')}</button>
    </section>
  );
}

