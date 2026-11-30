import { useRef, useState } from 'react';
import { distanceMeters } from './haversine';

// Punto di prova: sostituisci con coordinate prese da una mappa
const TARGET = { lat: 41.108810, lng: 16.879121 };

type Reading = { t: string; lat: number; lng: number; acc: number; dist: number };

export default function GpsProbe() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const watchId = useRef<number | null>(null);

  function start() {
    if (!('geolocation' in navigator)) {
      setError('Geolocalizzazione non supportata');
      return;
    }
    setError(null);
    setRunning(true);
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const r: Reading = {
          t: new Date().toISOString(),
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          acc: p.coords.accuracy,
          dist: distanceMeters({ lat: p.coords.latitude, lng: p.coords.longitude }, TARGET),
        };
        setReadings((prev) => [r, ...prev].slice(0, 300));
      },
      (e) => setError(`Errore ${e.code}: ${e.message}`),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  }

  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setRunning(false);
  }

  function copyCsv() {
    const rows = ['ora,lat,lng,accuratezza_m,distanza_m'].concat(
      [...readings]
        .reverse()
        .map((r) => `${r.t},${r.lat},${r.lng},${r.acc.toFixed(1)},${r.dist.toFixed(1)}`),
    );
    navigator.clipboard.writeText(rows.join('\n')).catch(() => setError('Copia non riuscita'));
  }

  const last = readings[0];

  return (
    <section style={{ marginTop: 24 }}>
      <h2>Prova GPS</h2>
      <button onClick={running ? stop : start}>{running ? 'Ferma' : 'Avvia'}</button>{' '}
      <button onClick={copyCsv} disabled={readings.length === 0}>
        Copia CSV
      </button>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {last && (
        <p>
          Accuratezza: {last.acc.toFixed(0)} m. Distanza dal punto: {last.dist.toFixed(0)} m.
          Letture: {readings.length}
        </p>
      )}
    </section>
  );
}
