import { describe, it, expect } from 'vitest';
import { distanceMeters, isInsideCircle } from './haversine';

describe('distanceMeters', () => {
  it('è zero per lo stesso punto', () => {
    const p = { lat: 41.13, lng: 16.87 };
    expect(distanceMeters(p, p)).toBe(0);
  });

  it('un grado di latitudine vale circa 111 km', () => {
    const d = distanceMeters({ lat: 41, lng: 16 }, { lat: 42, lng: 16 });
    expect(d).toBeGreaterThan(111000);
    expect(d).toBeLessThan(111400);
  });
});

describe('isInsideCircle', () => {
  const centro = { lat: 41.13, lng: 16.87 };

  it('riconosce un punto vicino', () => {
    expect(isInsideCircle({ lat: 41.1301, lng: 16.87 }, centro, 40)).toBe(true);
  });

  it('esclude un punto lontano', () => {
    expect(isInsideCircle({ lat: 41.14, lng: 16.87 }, centro, 40)).toBe(false);
  });
});
