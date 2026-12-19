import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadAllPois } from './content/loader';
import type { Lang, Poi } from './content/types';
import { onPoiEntered } from './game/actions';
import { emptyProgress, loadAllProgress, provisionalPoints } from './game/progress';
import type { PoiProgress } from './game/progress';
import { useGeofence } from './geo/useGeofence';
import type { Fix } from './geo/pipeline';
import { getMeta } from './offline/db';
import { startSyncTriggers } from './offline/sync';
import MapView from './ui/MapView';
import Onboarding from './ui/Onboarding';
import PoiPage from './ui/PoiPage';
import Profile from './ui/Profile';
import Ranking from './ui/Ranking';

type Tab = 'map' | 'ranking' | 'profile';

const shellStyle = {
  padding: 16,
  fontFamily: 'sans-serif',
  maxWidth: 640,
  margin: '0 auto',
} as const;

export default function App() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('it') ? 'it' : 'en';

  const [registered, setRegistered] = useState<boolean | null>(null);
  const [pois, setPois] = useState<Poi[]>([]);
  const [progress, setProgress] = useState<Record<string, PoiProgress>>({});
  const [tab, setTab] = useState<Tab>('map');
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => setProgress(await loadAllProgress()), []);

  useEffect(() => {
    void (async () => {
      setRegistered(Boolean(await getMeta<string>('token')));
      await refresh();
      try {
        setPois(await loadAllPois());
      } catch {
        setToast('Contenuti non disponibili: serve almeno un primo avvio con rete.');
      }
      startSyncTriggers();
    })();
  }, [refresh]);

  const handleEnter = useCallback(
    async (poiId: string, fix: Fix) => {
      const poi = pois.find((p) => p.id === poiId);
      if (!poi) return;
      if (await onPoiEntered(poi, fix)) {
        setToast(t('unlocked', { title: poi.i18n[lang].title }));
        await refresh();
      }
    },
    [pois, lang, t, refresh],
  );

  // La posizione parte SOLO dopo la registrazione con consenso
  const { fix, error, simulate } = useGeofence(pois, registered === true, (id, f) => void handleEnter(id, f));

  // Il token non vale più (o è stato tolto): si torna alla schermata di accesso
  useEffect(() => {
    const h = () => setRegistered(false);
    window.addEventListener('explore:no-session', h);
    return () => window.removeEventListener('explore:no-session', h);
  }, []);

  if (registered === null) return null;
  if (!registered) {
    return (
      <main style={shellStyle}>
        <Onboarding lang={lang} onDone={() => void refresh().then(() => setRegistered(true))} />
      </main>
    );
  }

  const poi = pois.find((p) => p.id === selected);
  const visitedIds = Object.values(progress).filter((p) => p.visited).map((p) => p.poiId);

  return (
    <main style={shellStyle}>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {(['map', 'ranking', 'profile'] as Tab[]).map((x) => (
          <button key={x} onClick={() => { setTab(x); setSelected(null); }} disabled={tab === x}>
            {t(`tab.${x}`)}
          </button>
        ))}
      </nav>

      {toast && <p onClick={() => setToast(null)} style={{ background: '#e8f5e9', padding: 8 }}>{toast}</p>}
      {error && <p style={{ color: 'crimson' }}>GPS: {error}</p>}

      {tab === 'map' && !poi && (
        <>
          <MapView pois={pois} visitedIds={visitedIds} fix={fix} onSelect={setSelected} />
          {import.meta.env.DEV &&
            pois.map((p) => (
              <button key={p.id} onClick={() => simulate(p)} style={{ marginTop: 8, display: 'block' }}>
                {t('dev.simulate')} {p.i18n[lang].title}
              </button>
            ))}
        </>
      )}
      {tab === 'map' && poi && (
        <PoiPage
          poi={poi}
          lang={lang}
          progress={progress[poi.id] ?? emptyProgress(poi.id)}
          onChange={() => void refresh()}
          onBack={() => setSelected(null)}
        />
      )}
      {tab === 'ranking' && <Ranking />}
      {tab === 'profile' && <Profile provisional={provisionalPoints(progress, pois)} />}
    </main>
  );
}

