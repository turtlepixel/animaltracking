// Display formatting for distances and speeds. Every on-screen distance or
// speed goes through these so the Metric/Imperial preference applies everywhere.
export type Units = 'metric' | 'imperial';

const KM_PER_MILE = 1.609344;

function fmt(value: number, digits: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** 100+ rounds to a whole number, smaller values keep one decimal. */
export function formatDistance(km: number, units: Units): string {
  if (!Number.isFinite(km)) return '—';
  const value = units === 'imperial' ? km / KM_PER_MILE : km;
  const unit = units === 'imperial' ? 'mi' : 'km';
  return `${fmt(value, Math.abs(value) >= 100 ? 0 : 1)} ${unit}`;
}

export function formatSpeed(kmh: number, units: Units): string {
  if (!Number.isFinite(kmh)) return '—';
  return units === 'imperial' ? `${fmt(kmh / KM_PER_MILE, 1)} mph` : `${fmt(kmh, 1)} km/h`;
}
