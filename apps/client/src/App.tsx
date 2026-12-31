
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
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
import Onboarding from './ui/Onboarding';
import PoiPage from './ui/PoiPage';
import Profile from './ui/Profile';
import Ranking from './ui/Ranking';

// La mappa pesa molto: si scarica solo quando serve
const MapView = lazy(() => import('./ui/MapView'));

type Tab = 'map' | 'ranking' | 'profile';
const TABS: Tab[] = ['map', 'ranking', 'profile'];
const TAB_ICON: Record<Tab, string> = {
  map: '🗺️',
  ranking: '🏆',
  profile: '👤',
};

export default function App() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language.startsWith('it') ? 'it' : 'en';

  const [registered, setRegistered] = useState<boolean | null>(null);
  const [pois, setPois] = useState<Poi[]>([]);
  const [progress, setProgress] = useState<Record<string, PoiProgress>>({});
  const [tab, setTab] = useState<Tab>('map');
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [contentError, setContentError] = useState(false);

  const refresh = useCallback(async () => setProgress(await loadAllProgress()), []);

  useEffect(() => {
    void (async () => {
      setRegistered(Boolean(await getMeta<string>('token')));
      await refresh();
      try {
        setPois(await loadAllPois());
      } catch {
        setContentError(true);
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
  const { fix, error, simulate } = useGeofence(
    pois,
    registered === true,
    (id, f) => void handleEnter(id, f),
  );

  // Il token non vale più (o è stato tolto): si torna alla schermata di accesso
  useEffect(() => {
    const h = () => setRegistered(false);
    window.addEventListener('explore:no-session', h);
    return () => window.removeEventListener('explore:no-session', h);
  }, []);

  if (registered === null) return null;
  if (!registered) {
    return (
      <Onboarding
        lang={lang}
        onDone={() => void refresh().then(() => setRegistered(true))}
      />
    );
  }

  const poi = pois.find((p) => p.id === selected);
  const visitedIds = Object.values(progress)
    .filter((p) => p.visited)
    .map((p) => p.poiId);
  const progressLabel = t('map.progress', {
    visited: visitedIds.length,
    total: pois.length,
  });

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">ExpLore</span>
        <span className="chip" aria-label={t('points.provisional')}>
          ⭐ {provisionalPoints(progress, pois)}
        </span>
      </header>

      <main className="content">
        {toast && (
          <div className="toast" role="status">
            <span>{toast}</span>
            <button
              type="button"
              aria-label={t('toast.close')}
              onClick={() => setToast(null)}
            >
              ×
            </button>
          </div>
        )}

        {contentError && (
          <p className="notice notice-bad" role="alert">
            {t('content.unavailable')}
          </p>
        )}

        {error && (
          <p className="notice notice-bad" role="alert">
            {t(`gps.error.${error}`)}
          </p>
        )}

        {tab === 'map' && !poi && (
          <>
            <div className="card">
              <strong>{progressLabel}</strong>

              {fix && (
                <span className="chip">
                  {t('gps.accuracy', {
                    m: Math.round(fix.accuracy),
                  })}
                </span>
              )}

              <progress
                className="meter"
                max={Math.max(pois.length, 1)}
                value={visitedIds.length}
                aria-label={progressLabel}
              />
            </div>

            <Suspense fallback={<p role="status">{t('map.loading')}</p>}>
              <MapView
                pois={pois}
                visitedIds={visitedIds}
                fix={fix}
                onSelect={setSelected}
              />
            </Suspense>

            <h2 className="section-title">{t('map.title')}</h2>

            <ul className="poi-list" aria-label={t('map.list')}>
              {pois.map((p) => {
                const visited = visitedIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      className="poi-item"
                      onClick={() => setSelected(p.id)}
                    >
                      <span className="poi-name">
                        {p.i18n[lang].title}
                      </span>
                      <span className={visited ? 'chip chip-good' : 'chip'}>
                        {visited
                          ? `✓ ${t('map.visited')}`
                          : `🔒 ${t('poi.lockedTag')}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {import.meta.env.DEV && (
              <details className="dev">
                <summary>{t('dev.title')}</summary>
                {pois.map((p) => (
                  <button key={p.id} onClick={() => simulate(p)}>
                    {t('dev.simulate')} {p.i18n[lang].title}
                  </button>
                ))}
              </details>
            )}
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

        {tab === 'profile' && (
          <Profile provisional={provisionalPoints(progress, pois)} />
        )}
      </main>

      <nav className="tabbar" aria-label={t('nav.label')}>
        {TABS.map((x) => (
          <button
            key={x}
            className="tab"
            onClick={() => {
              setTab(x);
              setSelected(null);
            }}
            aria-current={tab === x ? 'page' : undefined}
          >
            <span className="tab-icon" aria-hidden="true">
              {TAB_ICON[x]}
            </span>
            {t(`tab.${x}`)}
          </button>
        ))}
      </nav>
    </div>
  );
}
