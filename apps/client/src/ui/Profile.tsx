import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deleteAccount } from '../offline/api';
import { db, getMeta } from '../offline/db';

export default function Profile({ provisional }: { provisional: number }) {
  const { t, i18n } = useTranslation();
  const [official, setOfficial] = useState(0);
  const [pending, setPending] = useState(0);
  const [rejections, setRejections] = useState<string[]>([]);

  useEffect(() => {
    const load = async () => {
      setOfficial((await getMeta<number>('totalPoints')) ?? 0);
      setPending(await db.outbox.count());
      setRejections((await getMeta<string[]>('rejections')) ?? []);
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

  return (
    <section style={{ display: 'grid', gap: 8 }}>
      <p>{t('points.provisional')}: {provisional}</p>
      <p>{t('points.official')}: {official}</p>
      <p>{t('pending')}: {pending}</p>
      {rejections.length > 0 && <pre>{rejections.join('\n')}</pre>}
      <button onClick={() => void i18n.changeLanguage(i18n.language === 'it' ? 'en' : 'it')}>IT / EN</button>
      <button onClick={() => void remove()}>{t('profile.delete')}</button>
    </section>
  );
}
