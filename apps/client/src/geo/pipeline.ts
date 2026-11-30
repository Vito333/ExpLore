import { distanceMeters } from './haversine';

export interface Fix {
  lat: number;
  lng: number;
  accuracy: number; // metri
  t: number; // millisecondi
}

export interface Fence {
  id: string;
  lat: number;
  lng: number;
  radiusMeters: number;
}

export interface GeofenceConfig {
  maxAccuracyM: number; // letture più imprecise vengono scartate
  exitMarginM: number; // si esce solo oltre raggio + margine (isteresi)
  confirmFixes: number; // letture consecutive dentro per confermare
  minDwellMs: number; // permanenza minima dentro
  maxSpeedMps: number; // salti più veloci sono rumore
}

export const DEFAULT_CONFIG: GeofenceConfig = {
  maxAccuracyM: 50,
  exitMarginM: 20,
  confirmFixes: 2,
  minDwellMs: 3000,
  maxSpeedMps: 55,
};

export interface GeofenceEvent {
  type: 'PoiEntered' | 'PoiExited';
  poiId: string;
  fix: Fix;
}

interface FenceState {
  inside: boolean;
  consecutive: number;
  firstAt: number;
}

export class GeofenceEngine {
  private readonly fences: Fence[];
  private readonly cfg: GeofenceConfig;
  private readonly states = new Map<string, FenceState>();
  private last: Fix | null = null;

  constructor(fences: Fence[], cfg: Partial<GeofenceConfig> = {}) {
    this.fences = fences;
    this.cfg = { ...DEFAULT_CONFIG, ...cfg };
    for (const f of fences) this.states.set(f.id, { inside: false, consecutive: 0, firstAt: 0 });
  }

  push(fix: Fix): GeofenceEvent[] {
    // filtro 1: precisione dichiarata
    if (fix.accuracy > this.cfg.maxAccuracyM) return [];

    // filtro 2: plausibilità (salti e velocità impossibili)
    if (this.last) {
      const seconds = (fix.t - this.last.t) / 1000;
      if (seconds > 0 && distanceMeters(this.last, fix) / seconds > this.cfg.maxSpeedMps) return [];
    }
    this.last = fix;

    const events: GeofenceEvent[] = [];
    for (const f of this.fences) {
      const st = this.states.get(f.id)!;
      const d = distanceMeters(fix, f);

      if (!st.inside) {
        if (d <= f.radiusMeters) {
          // filtri 3 e 4: conferme successive e permanenza minima
          if (st.consecutive === 0) st.firstAt = fix.t;
          st.consecutive += 1;
          if (st.consecutive >= this.cfg.confirmFixes && fix.t - st.firstAt >= this.cfg.minDwellMs) {
            st.inside = true;
            events.push({ type: 'PoiEntered', poiId: f.id, fix });
          }
        } else {
          st.consecutive = 0;
        }
      } else if (d > f.radiusMeters + this.cfg.exitMarginM) {
        // isteresi: per uscire serve un raggio più largo di quello di ingresso
        st.inside = false;
        st.consecutive = 0;
        events.push({ type: 'PoiExited', poiId: f.id, fix });
      }
    }
    return events;
  }
}
