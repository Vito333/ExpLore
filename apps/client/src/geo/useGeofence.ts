import { useCallback, useEffect, useRef, useState } from 'react';
import type { Poi } from '../content/types';
import { GeofenceEngine } from './pipeline';
import type { Fix, GeofenceEvent } from './pipeline';

export type GpsError = 'denied' | 'unavailable' | 'timeout';

export function useGeofence(
  pois: Poi[],
  enabled: boolean,
  onEnter: (poiId: string, fix: Fix) => void,
) {
  const [fix, setFix] = useState<Fix | null>(null);
  const [error, setError] = useState<GpsError | null>(null);
  const engineRef = useRef<GeofenceEngine | null>(null);
  const onEnterRef = useRef(onEnter);

  useEffect(() => {
    onEnterRef.current = onEnter;
  });

  const dispatch = useCallback((f: Fix, events: GeofenceEvent[]) => {
    for (const e of events) if (e.type === 'PoiEntered') onEnterRef.current(e.poiId, f);
  }, []);

  useEffect(() => {
    if (!enabled || pois.length === 0 || !('geolocation' in navigator)) return;
    const engine = new GeofenceEngine(
      pois.map((p) => ({
        id: p.id,
        lat: p.geofence.lat,
        lng: p.geofence.lng,
        radiusMeters: p.geofence.radiusMeters,
      })),
    );
    engineRef.current = engine;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const f: Fix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          t: pos.timestamp,
        };
        setFix(f);
        setError(null);
        dispatch(f, engine.push(f));
      },
      (e) => setError(e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
      engineRef.current = null;
    };
  }, [enabled, pois, dispatch]);

  const simulate = useCallback(
    (poi: Poi) => {
      const engine = engineRef.current;
      if (!engine) return;
      const base = Date.now();
      for (const dt of [0, 1500, 3000]) {
        const f: Fix = { lat: poi.geofence.lat, lng: poi.geofence.lng, accuracy: 5, t: base + dt };
        setFix(f);
        dispatch(f, engine.push(f));
      }
    },
    [dispatch],
  );

  return { fix, error, simulate };
}
