// Display format for typed claim codes: uppercase, groups of four joined by
// dashes. Server codes are 10 characters (supabase/functions/_shared/codes.ts)
// and test codes up to 9, so allow 12.
const MAX_LEN = 12;

export function formatClaimCode(raw: string): string {
  const c = raw
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, MAX_LEN);
  return c.match(/.{1,4}/g)?.join('-') ?? '';
}

/** Characters + dashes the input may hold. */
export const CLAIM_CODE_INPUT_MAX = MAX_LEN + Math.ceil(MAX_LEN / 4) - 1;
