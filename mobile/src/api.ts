import { supabase } from './supabase';
import type { Rarity } from './rarity';
import type { FollowedMilestone } from './rangerJourney';
import { toLearnCard, toQuizQuestion, toTopic, type LearnCard, type QuizPasses, type Subject, type Topic } from './learn';
import { usableQuestions, type QuizQuestion } from './quiz';
import type {
  Adoption,
  Animal,
  Journey,
  Order,
  Partner,
  Product,
  ReferralStatus,
  RevealResult,
  ShippingAddress,
  Species,
  SpeciesCategory,
  Store,
} from './types';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Calls an Edge Function. With no connection, fetch's own error ("Network request failed") is no help to a shopper. */
function callServer(name: string, init: RequestInit): Promise<Response> {
  return fetch(`${SUPABASE_URL}/functions/v1/${name}`, init).catch(() => {
    throw new Error("We couldn't reach Wanderling. Check your connection and try again.");
  });
}

/** Normalize whatever a QR encodes (URL or raw) down to the bare code. */
export function extractCode(raw: string): string {
  const trimmed = raw.trim();
  // If it's a URL like wanderling://claim?code=WNDR8K4T or https://.../c/WNDR8K4T
  const m = trimmed.match(/(?:code=|\/c\/)([A-Za-z0-9-]+)/);
  const candidate = m ? m[1] : trimmed;
  return candidate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/** Scan → reveal. Calls the SECURITY DEFINER claim_animal() RPC. */
export async function claimAnimal(code: string): Promise<RevealResult> {
  const { data, error } = await supabase.rpc('claim_animal', { p_code: code });
  if (error) throw new Error(error.message);
  return data as RevealResult;
}

// DEV ONLY: the seeded + migration test codes. The reveal button "scans" these
// in turn (via the normal claim_animal path) so testing needs no extra setup —
// it's a real scan, just without the typing. Single-use, like real codes; the
// reset button recycles them.
const DEV_TEST_CODES = [
  'TORTOISE1',
  'ELEPHANT1',
  'HUMPBACK1',
  'OSPREY001',
  'VULTURE01',
  'TURTLE001',
  'WOLF0001',
  'SEACRIT01',
  'LANDLUBBR',
  'SKYHIGH01',
  'WANDER001',
  'WANDER002',
  'WNDR8K4T',
  'SEATRTL2',
  'WLFPCK01',
  'FREEWILD',
];

/** DEV ONLY: simulate a scan — try each known test code until one reveals an animal. */
export async function devSimulateScan(): Promise<RevealResult> {
  let lastErr: unknown;
  for (const code of DEV_TEST_CODES) {
    try {
      return await claimAnimal(code);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error('All test codes are used up. Tap "Reset my collection" to recycle them (needs patch_dev_testing.sql applied once).');
}

/** DEV ONLY: wipe my collection + un-claim my codes so they work again (dev_reset_me RPC). */
export async function devResetMe(): Promise<{ animals_removed: number; codes_reset: number }> {
  const { data, error } = await supabase.rpc('dev_reset_me');
  if (error) throw new Error(error.message);
  return data as { animals_removed: number; codes_reset: number };
}

// `*` (not a column list) so a not-yet-applied migration adds fields instead of
// breaking the query.
const ADOPTION_SELECT = '*, animal:animals(*, species:species(*))';

export async function getMyAnimals(): Promise<Adoption[]> {
  const { data, error } = await supabase.from('adoptions').select(ADOPTION_SELECT).order('adopted_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Adoption[];
}

export async function getAdoption(animalId: string): Promise<Adoption | null> {
  const { data, error } = await supabase.from('adoptions').select(ADOPTION_SELECT).eq('animal_id', animalId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as Adoption) ?? null;
}

export async function getAnimal(id: string): Promise<Animal | null> {
  const { data, error } = await supabase
    .from('animals')
    .select('*, species:species(*), data_source:data_sources(delay_days, license, attribution_text, study_url)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as Animal) ?? null;
}

/** Every animal, for the card collection (owned and still-to-collect). */
export async function getCatalogAnimals(): Promise<Animal[]> {
  const { data, error } = await supabase.from('animals').select('*, species:species(*)');
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Animal[];
}

/** Species id → painted shop banner, used as card art until species have their own painting. */
export async function getSpeciesPaintings(): Promise<Map<string, string>> {
  const products = await getProducts();
  const m = new Map<string, string>();
  for (const p of products) if (p.unlock_species_id && p.banner_image && !m.has(p.unlock_species_id)) m.set(p.unlock_species_id, p.banner_image);
  return m;
}

export async function getSpecies(id: string): Promise<Species | null> {
  const { data, error } = await supabase.from('species').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as Species) ?? null;
}

export async function getJourney(animalId: string, maxPoints = 500): Promise<Journey> {
  const { data, error } = await supabase.rpc('get_journey', {
    p_animal_id: animalId,
    p_max_points: maxPoints,
  });
  if (error) throw new Error(error.message);
  return data as Journey;
}

/** One plottable point per unlocked animal, for the home globe. */
export interface GlobePoint {
  animal_id: string;
  name: string;
  rarity: Rarity;
  category: SpeciesCategory;
  hero_image: string | null;
  lat: number | null;
  lng: number | null;
  from_lat: number | null;
  from_lng: number | null;
  species_id: string;
  status: 'active' | 'complete' | 'retired';
  last_known_at: string | null;
}

export async function getMyGlobePoints(): Promise<GlobePoint[]> {
  const { data, error } = await supabase.rpc('get_my_globe_points');
  if (error) throw new Error(error.message);
  return (data ?? []) as GlobePoint[];
}

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').eq('active', true);
  if (error) throw new Error(error.message);
  // Reward-only products (the VIP Bracelet) are earned, never sold. Filtered
  // here rather than in SQL so this works before migration 0012.
  return ((data ?? []) as unknown as Product[]).filter((p) => !p.reward_only);
}

/**
 * Sign out. Only safe for users with a linked identity (email/Apple/Google):
 * an anonymous user who signs out can never get back to their uid, so their
 * collection and claimed codes are lost for good. Callers must check
 * session.user.is_anonymous first (see Account tab).
 */
/** No journey alerts about animals that are no longer yours on this phone. Loaded lazily (native module). */
async function stopJourneyNotices(): Promise<void> {
  try {
    await (await import('./notifications')).cancelAll();
  } catch {
    // alerts unavailable in this build
  }
}

export async function signOut(): Promise<void> {
  await stopJourneyNotices();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function updateDedication(adoptionId: string, dedication: string): Promise<void> {
  const { error } = await supabase.from('adoptions').update({ dedication }).eq('id', adoptionId);
  if (error) throw new Error(error.message);
}

export interface CartLine {
  product_id: string;
  variant: string | null;
  qty: number;
}

export interface CreatePaymentResult {
  order_id: string;
  payment_url: string;
  total_cents: number;
  currency: string;
}

/** Kicks off checkout: server re-prices the cart and returns a hosted payment page. */
export async function createPayment(cart: CartLine[], email: string, shipping: ShippingAddress): Promise<CreatePaymentResult> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in.');

  const res = await callServer('create-payment', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY ?? '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ cart, email, shipping }),
  });

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.error ?? 'Payment could not be started.');
  }
  return body as CreatePaymentResult;
}

const ORDER_SELECT = '*, order_items(*, products(title))';

export async function getMyOrders(): Promise<Order[]> {
  const { data, error } = await supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Order[];
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await supabase.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as Order) ?? null;
}

/** "You're follower #rank of total" for one animal. rank is null if you don't follow it. */
export async function getFollowerRank(animalId: string): Promise<{ rank: number | null; total: number }> {
  const { data, error } = await supabase.rpc('get_follower_rank', { p_animal_id: animalId });
  if (error) throw new Error(error.message);
  return data as { rank: number | null; total: number };
}

/** Remove an animal from your collection. The claim code is not reusable. */
export async function unfollowAnimal(adoptionId: string): Promise<void> {
  const { error } = await supabase.rpc('unfollow_animal', { p_adoption_id: adoptionId });
  if (error) throw new Error(error.message);
}

/** The per-animal bell. Clients may update only `dedication` and `notify` (0007/0008). */
export async function setAnimalNotify(adoptionId: string, on: boolean): Promise<void> {
  const { error } = await supabase.from('adoptions').update({ notify: on }).eq('id', adoptionId);
  if (error) throw new Error(error.message);
}

export async function getPartners(): Promise<Partner[]> {
  const { data, error } = await supabase.from('conservation_partners').select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as Partner[];
}

export async function getPartnerForSpecies(speciesId: string): Promise<Partner | null> {
  const { data, error } = await supabase
    .from('conservation_partners')
    .select('*')
    // species_ids is jsonb, so the containment value must be JSON text; a JS
    // array would be sent as a Postgres array literal and rejected.
    .contains('species_ids', JSON.stringify([speciesId]))
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Partner) ?? null;
}

/** Every species, for the Animals carousel and Impact totals. */
/** Milestones of the given animals, for the Ranger tab's "Your journey". */
export async function getMilestonesFor(animalIds: string[]): Promise<FollowedMilestone[]> {
  if (animalIds.length === 0) return [];
  const { data, error } = await supabase
    .from('journey_milestones')
    .select('animal_id, ts, title, place_label')
    .in('animal_id', animalIds)
    .not('ts', 'is', null);
  if (error) throw new Error(error.message);
  return (data ?? []).map((m: { animal_id: string; ts: string; title: string; place_label: string | null }) => ({
    animalId: m.animal_id,
    t: Date.parse(m.ts),
    title: m.title,
    place: m.place_label,
  }));
}

// ---- Encyclopedia (migration 0017) ----------------------------------------
// Reads never throw: before the migration, or offline, a screen simply shows
// no cards, no quiz and no topics.

const subjectFilter = (s: Subject): [string, string] => ('speciesId' in s ? ['species_id', s.speciesId] : ['topic_id', s.topicId]);

/** The fact cards for a species or topic, in order. */
export async function getLearnCards(subject: Subject): Promise<LearnCard[]> {
  const [col, id] = subjectFilter(subject);
  const { data, error } = await supabase.from('learn_cards').select('*').eq(col, id).order('position');
  if (error || !Array.isArray(data)) return [];
  return data.map(toLearnCard);
}

/** The playable quiz questions for a species or topic, in order. */
export async function getQuiz(subject: Subject): Promise<QuizQuestion[]> {
  const [col, id] = subjectFilter(subject);
  const { data, error } = await supabase.from('quiz_questions').select('*').eq(col, id).order('position');
  if (error || !Array.isArray(data)) return [];
  return usableQuestions(data.map(toQuizQuestion));
}

export async function getTopics(): Promise<Topic[]> {
  const { data, error } = await supabase.from('topics').select('*').order('position');
  if (error || !Array.isArray(data)) return [];
  return data.map(toTopic);
}

export async function getTopic(id: string): Promise<Topic | null> {
  const { data, error } = await supabase.from('topics').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return toTopic(data);
}

/** The quizzes you've passed (your stickers). */
export async function getMyQuizPasses(): Promise<QuizPasses> {
  const passes: QuizPasses = { species: new Set(), topics: new Set() };
  const { data, error } = await supabase.from('quiz_passes').select('species_id, topic_id');
  if (error || !Array.isArray(data)) return passes;
  for (const r of data as { species_id: string | null; topic_id: string | null }[]) {
    if (r.species_id) passes.species.add(r.species_id);
    if (r.topic_id) passes.topics.add(r.topic_id);
  }
  return passes;
}

/** Saves a passed quiz. Throws the server's error (e.g. not_owner) so the quiz screen can offer a retry. */
export async function recordQuizPass(subject: Subject): Promise<void> {
  const args = 'speciesId' in subject ? { p_species_id: subject.speciesId } : { p_topic_id: subject.topicId };
  const { error } = await supabase.rpc('record_quiz_pass', args);
  if (error) throw new Error(error.message);
}

export async function getAllSpecies(): Promise<Species[]> {
  const { data, error } = await supabase.from('species').select('*').order('common_name');
  if (error) throw new Error(error.message);
  return (data ?? []) as Species[];
}

/**
 * The keepsake that unlocks this species: a product for exactly this species,
 * else one for its whole category, else null.
 */
export async function getProductForSpecies(speciesId: string): Promise<Product | null> {
  const { data: exact, error } = await supabase
    .from('products')
    .select('*')
    .eq('active', true)
    .eq('unlock_species_id', speciesId)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (exact) return exact as Product;

  const { data: sp, error: spErr } = await supabase.from('species').select('category').eq('id', speciesId).maybeSingle();
  if (spErr) throw new Error(spErr.message);
  if (!sp) return null;
  const { data: byCategory, error: catErr } = await supabase
    .from('products')
    .select('*')
    .eq('active', true)
    .eq('unlock_category', sp.category)
    .limit(1)
    .maybeSingle();
  if (catErr) throw new Error(catErr.message);
  return (byCategory as Product) ?? null;
}

export interface MyProfile {
  display_name: string | null;
  created_at: string;
  marketing_consent: boolean;
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase.from('profiles').select('display_name, created_at, marketing_consent').eq('id', auth.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as MyProfile) ?? null;
}

async function updateMyProfile(patch: Partial<Pick<MyProfile, 'display_name' | 'marketing_consent'>>): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('not signed in');
  const { error } = await supabase.from('profiles').update(patch).eq('id', auth.user.id);
  if (error) throw new Error(error.message);
}

export const updateDisplayName = (name: string) => updateMyProfile({ display_name: name });
export const setMarketingConsent = (on: boolean) => updateMyProfile({ marketing_consent: on });

/** Server-priced cart: what the user will actually be charged (display only). */
export interface CartQuote {
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  free_shipping_from_cents: number;
  /** Products no longer for sale — drop these lines (reconcileCart). */
  invalid_product_ids: string[];
  /** Lines whose colour is no longer offered (absent from older deploys). */
  invalid_lines?: { product_id: string; variant: string | null }[];
}

export async function quoteCart(cart: CartLine[]): Promise<CartQuote> {
  const res = await callServer('quote-cart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY ?? ''}`,
      apikey: SUPABASE_ANON_KEY ?? '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ cart }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? 'Could not price your cart.');
  return body as CartQuote;
}

// ---------------------------------------------------------------------------
// Email sign-in with a one-time code. Guests "link" an email to their current
// account (keeps their animals); returning users "sign in" to an existing one.
// The email templates must include {{ .Token }} for codes to arrive.
// ---------------------------------------------------------------------------
export type EmailAuthMode = 'link' | 'sign-in';

/** The email already belongs to another account (link mode only). */
export class EmailTakenError extends Error {
  constructor() {
    super('That email already has an account.');
    this.name = 'EmailTakenError';
  }
}

export async function startEmailAuth(email: string, mode: EmailAuthMode): Promise<void> {
  if (mode === 'link') {
    const { error } = await supabase.auth.updateUser({ email });
    if (error) {
      if (error.code === 'email_exists') throw new EmailTakenError();
      throw error;
    }
    return;
  }
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, code: string, mode: EmailAuthMode): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: mode === 'link' ? 'email_change' : 'email' });
  if (error) throw error;
}

/**
 * Permanently delete the signed-in account (server side, service role), then
 * sign out locally — the auth provider starts a fresh guest afterwards.
 */
export async function deleteAccount(): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in.');

  const res = await callServer('delete-account', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY ?? '', 'Content-Type': 'application/json' },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? 'Could not delete your account.');

  // The user no longer exists server-side; a local sign-out clears the session.
  await stopJourneyNotices();
  await supabase.auth.signOut({ scope: 'local' });
}

// ---------------------------------------------------------------------------
// Invite friends (migration 0012 + claim-referral-reward). The server counts
// and enforces everything; see src/referral.ts for the rules.
// ---------------------------------------------------------------------------
export async function getMyReferrals(): Promise<ReferralStatus> {
  const { data, error } = await supabase.rpc('get_my_referrals');
  if (error) throw new Error(error.message);
  return data as ReferralStatus;
}

export async function redeemInvite(code: string): Promise<{ referrer_name: string | null }> {
  const { data, error } = await supabase.rpc('redeem_invite', { p_code: code });
  if (error) throw new Error(error.message);
  return data as { referrer_name: string | null };
}

export async function claimReferralReward(email: string, shipping: ShippingAddress): Promise<{ order_id: string }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in.');

  const res = await callServer('claim-referral-reward', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, shipping }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? 'Could not claim your reward.');
  return body as { order_id: string };
}

/** Retailers for the store locator (migration 0013); active ones only via RLS. */
export async function getStores(): Promise<Store[]> {
  const { data, error } = await supabase.from('stores').select('id, name, address, city, country, lat, lng, url, phone').order('name');
  if (error) throw new Error(error.message);
  return (data ?? []) as Store[];
}
