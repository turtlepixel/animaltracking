// IUCN Red List categories, most to least threatened, then the unassessed ones.
export const IUCN_SCALE = ['EX', 'EW', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE'] as const;
export type IucnCode = (typeof IUCN_SCALE)[number];

export const IUCN_LABEL: Record<IucnCode, string> = {
  EX: 'Extinct',
  EW: 'Extinct in the Wild',
  CR: 'Critically Endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near Threatened',
  LC: 'Least Concern',
  DD: 'Data Deficient',
  NE: 'Not Evaluated',
};

/** Accepts a code in any case or the full English label; anything else is NE. */
export function normalizeIucn(status: string | null | undefined): IucnCode {
  const s = (status ?? '').trim().toLowerCase();
  if (!s) return 'NE';
  const byCode = IUCN_SCALE.find((c) => c.toLowerCase() === s);
  if (byCode) return byCode;
  return IUCN_SCALE.find((c) => IUCN_LABEL[c].toLowerCase() === s) ?? 'NE';
}
