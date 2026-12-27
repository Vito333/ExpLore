import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Poi } from '../content/types';
import type { Fix } from '../geo/pipeline';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface Props {
  pois: Poi[];
  visitedIds: string[];
  fix: Fix | null;
  onSelect: (id: string) => void;
}

export default function MapView({ pois, visitedIds, fix, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const meRef = useRef<maplibregl.Marker | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const selectRef = useRef(onSelect);
  const visitedKey = visitedIds.join(',');

  useEffect(() => {
    selectRef.current = onSelect;
  });

  useEffect(() => {
    if (!box.current) return;
    const map = new maplibregl.Map({
      container: box.current,
      center: [16.8703, 41.1299],
      zoom: 15,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      },
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      meRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markers.current.forEach((m) => m.remove());
    markers.current = pois.map((p) => {
      const visited = visitedKey.split(',').includes(p.id);
      const m = new maplibregl.Marker({ color: visited ? '#2e7d32' : '#c4501b' })
        .setLngLat([p.geofence.lng, p.geofence.lat])
        .addTo(map);
      m.getElement().addEventListener('click', () => selectRef.current(p.id));
      return m;
    });
  }, [pois, visitedKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fix) return;
    if (!meRef.current) {
      meRef.current = new maplibregl.Marker({ color: '#1565c0' }).setLngLat([fix.lng, fix.lat]).addTo(map);
    } else {
      meRef.current.setLngLat([fix.lng, fix.lat]);
    }
  }, [fix]);

  return <div ref={box} className="map" />;
}
