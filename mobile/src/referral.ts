// Invite-friends programme: invite 5 friends who each claim an animal from a
// purchased keepsake to unlock a free VIP Bracelet. The server counts and
// enforces everything (get_my_referrals / redeem_invite / claim-referral-reward);
// these helpers are display and input only.
export const REFERRAL_GOAL = 5;

/** One flag per progress slot, filled for each qualified friend. */
export function referralSlots(qualified: number, goal = REFERRAL_GOAL): boolean[] {
  const n = Math.max(0, Math.min(goal, Math.floor(Number.isFinite(qualified) ? qualified : 0)));
  return Array.from({ length: goal }, (_, i) => i < n);
}

/** A typed code or a wanderwild://invite/<code> link, normalised; null if it can't be a code. */
export function parseInviteCode(input: string): string | null {
  const raw = input.trim();
  const fromLink = raw.match(/invite\/([A-Za-z0-9-]+)/i)?.[1];
  const code = (fromLink ?? raw).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return code.length >= 6 && code.length <= 10 ? code : null;
}

export function inviteMessage(code: string): string {
  return (
    `Come follow real wild animals with me on Wanderwild! ` +
    `Get the app and enter my invite code ${code} (or open wanderwild://invite/${code}).`
  );
}
