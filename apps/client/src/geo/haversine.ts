const R = 6371000; // raggio medio della Terra in metri
const rad = (g: number) => (g * Math.PI) / 180;

export type LatLng = { lat: number; lng: number };

export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function isInsideCircle(pos: LatLng, center: LatLng, radiusMeters: number): boolean {
  return distanceMeters(pos, center) <= radiusMeters;
}
