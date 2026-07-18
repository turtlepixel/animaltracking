// Paysera WebToPay request building + callback verification.
// Docs: https://developers.paysera.com/en/checkout/integrations/integration-callback
//
// Request:  data = urlsafe_base64(querystring(params));  sign(ss1) = md5(data + sign_password)
//           redirect user to  https://www.paysera.com/pay/?data=..&sign=..
// Callback: Paysera GETs our callbackurl with data + ss1 (+ ss2). We verify ss1
//           (md5 with the secret sign password — unforgeable without it), then
//           decode `data` for status/orderid/amount. We reply with the literal
//           text "OK" so Paysera marks the callback delivered.
//
// ss2 (RSA/SHA-1 against Paysera's public key) is the stronger check Paysera
// also recommends; ss1 already authenticates via the shared secret and is what
// we rely on for MVP. A hook for ss2 can be added without touching callers.

import { crypto } from 'https://deno.land/std@0.224.0/crypto/mod.ts';
import { encodeHex } from 'https://deno.land/std@0.224.0/encoding/hex.ts';

const PAY_URL = 'https://www.paysera.com/pay/';

function urlsafeBase64(bytes: Uint8Array): string {
  const b64 = btoa(String.fromCharCode(...bytes));
  return b64.replace(/\+/g, '-').replace(/\//g, '_');
}

function urlsafeBase64Decode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  return bin;
}

async function md5Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('MD5', new TextEncoder().encode(input));
  return encodeHex(new Uint8Array(digest));
}

/** Build the redirect URL to Paysera's hosted payment page. */
export async function buildPayseraRequest(
  params: Record<string, string | number>,
  signPassword: string,
): Promise<string> {
  const qs = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  const data = urlsafeBase64(new TextEncoder().encode(qs));
  const sign = await md5Hex(data + signPassword);
  return `${PAY_URL}?data=${data}&sign=${sign}`;
}

/** Verify a callback's ss1 signature and return the decoded params, or null. */
export async function verifyPayseraCallback(
  data: string,
  ss1: string,
  signPassword: string,
): Promise<Record<string, string> | null> {
  const expected = await md5Hex(data + signPassword);
  // constant-time-ish compare
  if (expected.length !== ss1.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ ss1.charCodeAt(i);
  if (diff !== 0) return null;

  const qs = urlsafeBase64Decode(data);
  const out: Record<string, string> = {};
  for (const pair of qs.split('&')) {
    const [k, v] = pair.split('=');
    if (k) out[decodeURIComponent(k)] = decodeURIComponent(v ?? '');
  }
  return out;
}
