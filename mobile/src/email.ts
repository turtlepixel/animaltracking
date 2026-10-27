// Pure helpers for email sign-in with a one-time code.

export function normalizeEmail(s: string): string {
  return s.trim().toLowerCase();
}

export function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(s));
}

/** Digits only, at most 10 (Supabase OTP length is configurable 6–10). */
export function cleanOtp(s: string): string {
  return s.replace(/\D/g, '').slice(0, 10);
}

export function isOtpReady(s: string): boolean {
  return /^\d{6,10}$/.test(s);
}

const MESSAGES: Record<string, string> = {
  otp_expired: 'That code has expired or is wrong. Request a new one.',
  over_email_send_rate_limit: 'Too many emails. Wait a minute and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  user_not_found: 'No account uses that email yet.',
  // signInWithOtp({ shouldCreateUser: false }) for an unknown email.
  otp_disabled: 'No account uses that email yet.',
  email_exists: 'That email already has an account.',
  email_address_invalid: 'Enter a valid email address.',
};

/** Supabase auth errors carry a stable `code`; map the common ones to plain text. */
export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && MESSAGES[code]) return MESSAGES[code];
  const message = (e as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && message) return message;
  return 'Something went wrong. Try again.';
}

/**
 * Signing in to another account switches this device to it; a guest's animals
 * stay behind on the guest account and can't be reached again. Warn first
 * whenever there's something to lose.
 */
export function warnGuestBeforeSignIn(p: { mode: 'link' | 'sign-in'; isGuest: boolean; adoptionCount: number }): boolean {
  return p.mode === 'sign-in' && p.isGuest && p.adoptionCount > 0;
}
