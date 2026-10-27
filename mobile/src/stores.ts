import type { Store } from './types';

// Store locator helpers: distance, search and ordering. No device location is
// used — the list is ordered by distance from wherever the map is centred.
type LatLng = { lat: number; lng: number };

const R_KM = 6371;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle (haversine) distance in km. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Case- and accent-insensitive: "tirane" finds "Tiranë".
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function filterStores(stores: Store[], query: string): Store[] {
  const q = fold(query.trim());
  if (!q) return stores;
  return stores.filter((s) => [s.name, s.city, s.country].some((f) => fold(f).includes(q)));
}

export function sortByDistance(stores: Store[], from: LatLng): (Store & { km: number })[] {
  return stores.map((s) => ({ ...s, km: distanceKm(from, s) })).sort((a, b) => a.km - b.km);
}
