import { describe, it, expect } from 'vitest';
import { GeofenceEngine } from './pipeline';

const CENTER = { lat: 41.13, lng: 16.87 };
const DEG_PER_METER = 1 / 111195;
const fix = (metersNorth: number, t: number, accuracy = 10) => ({
  lat: CENTER.lat + metersNorth * DEG_PER_METER,
  lng: CENTER.lng,
  accuracy,
  t,
});
const make = () =>
  new GeofenceEngine([{ id: 'p', ...CENTER, radiusMeters: 40 }], {
    confirmFixes: 2,
    minDwellMs: 3000,
    exitMarginM: 20,
  });

describe('GeofenceEngine', () => {
  it('non scatta con una sola lettura dentro', () => {
    expect(make().push(fix(5, 0))).toEqual([]);
  });

  it('scatta dopo conferme e permanenza minima', () => {
    const e = make();
    expect(e.push(fix(5, 0))).toEqual([]);
    expect(e.push(fix(6, 1500))).toEqual([]);
    const ev = e.push(fix(5, 3000));
    expect(ev).toHaveLength(1);
    expect(ev[0].type).toBe('PoiEntered');
  });

  it('ignora le letture imprecise', () => {
    const e = make();
    expect(e.push(fix(5, 0, 200))).toEqual([]);
    expect(e.push(fix(5, 1500, 200))).toEqual([]);
    expect(e.push(fix(5, 3000, 200))).toEqual([]);
  });

  it("emette l'ingresso una sola volta", () => {
    const e = make();
    e.push(fix(5, 0));
    e.push(fix(5, 1500));
    expect(e.push(fix(5, 3000))).toHaveLength(1);
    expect(e.push(fix(5, 4500))).toEqual([]);
  });

  it("usa l'isteresi in uscita", () => {
    const e = make();
    e.push(fix(5, 0));
    e.push(fix(5, 1500));
    e.push(fix(5, 3000));
    expect(e.push(fix(50, 10000))).toEqual([]); // oltre 40 m ma dentro il margine di uscita
    const ev = e.push(fix(70, 20000));
    expect(ev[0].type).toBe('PoiExited');
  });
  
  it('scarta letture con velocità sopra i 55 m/s', () => {
    const e = make();
    expect(e.push(fix(5, 0))).toEqual([]);
    expect(e.push(fix(205, 1000))).toEqual([]);
  });
});
