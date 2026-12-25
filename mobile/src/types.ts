import type { BiomeId } from './biomes';
import type { Rarity } from './rarity';

export type SpeciesCategory = 'sea' | 'land' | 'air';

export interface Species {
  id: string;
  common_name: string;
  scientific_name: string | null;
  category: SpeciesCategory;
  iucn_status: string | null;
  habitat: string | null;
  diet: string | null;
  range_description: string | null;
  threats: { name: string; severity: number }[];
  fun_facts: string[];
  hero_image: string | null;
  range_map_image: string | null;
  conservation_notes: string | null;
  /** Impact biome (migration 0009); null = not counted in Impact. */
  biome: BiomeId | null;
  /** Painted card art (migration 0016); until then cards use the shop banner. */
  card_painting?: string | null;
}

export interface Animal {
  id: string;
  species_id: string;
  name: string;
  rarity: Rarity;
  /** False for animals retired from new claims (still shown to their owners). */
  is_assignable?: boolean;
  tagged_place: string | null;
  tagged_on: string | null;
  tracker_type: string | null;
  status: string;
  hero_image: string | null;
  card_art: string | null;
  total_km: number;
  total_days: number;
  last_known_at: string | null;
  story: string | null;
  species?: Species | null;
  data_source?: DataSource | null;
}

export interface DataSource {
  delay_days: number;
  license: string;
  attribution_text: string | null;
  study_url: string | null;
}

export interface Adoption {
  id: string;
  animal_id: string;
  source: string;
  rarity_revealed: Rarity | null;
  dedication: string | null;
  certificate_url: string | null;
  adopted_at: string;
  /** The bell. Undefined only before migration 0008 is applied — treat as on. */
  notify: boolean;
  animal?: (Animal & { species?: Species | null }) | null;
}

export interface Product {
  id: string;
  type: string;
  title: string;
  unlock_species_id: string | null;
  unlock_category: SpeciesCategory | null;
  price_cents: number;
  currency: string;
  variants: string[];
  description: string | null;
  images: string[];
  conservation_cents: number;
  // Shop fields (migration 0010).
  collection: 'seasonal' | 'classic' | 'off_season';
  tagline: string | null;
  banner_image: string | null;
  /** Each swatch's `name` matches an entry in `variants`. */
  swatches: { name: string; hex: string; image: string | null }[];
  faq: { q: string; a: string }[];
  created_at?: string;
  /** Earned via referrals, never sold (migration 0012). */
  reward_only?: boolean;
}

export interface JourneyPoint {
  t: number; // epoch ms
  lat: number;
  lng: number;
  km: number;
}

export interface JourneyMilestone {
  day: number;
  t: number;
  title: string;
  description: string | null;
  place: string | null;
  km: number;
  image_url: string | null;
  credit: string | null;
}

export interface Partner {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  logo_url: string | null;
  species_ids: string[];
}

export interface Journey {
  animal_id: string;
  total_raw: number;
  stride: number;
  points: JourneyPoint[];
  milestones: JourneyMilestone[];
}

export type OrderStatus = 'pending' | 'paid' | 'fulfilled' | 'cancelled';

export interface ShippingAddress {
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  region?: string | null;
  postal: string;
  country: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant: string | null;
  qty: number;
  unit_price_cents: number;
  products?: { title: string } | null;
}

export interface Order {
  id: string;
  status: OrderStatus;
  email: string;
  currency: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  conservation_cents: number;
  shipping_address: ShippingAddress | null;
  created_at: string;
  order_items?: OrderItem[];
}

export interface RevealResult {
  adoption_id: string;
  animal: {
    id: string;
    name: string;
    rarity: Rarity;
    species_id: string;
    total_km: number;
    total_days: number;
    tagged_place: string | null;
    hero_image: string | null;
  };
}

/** Invite-friends progress (get_my_referrals, migration 0012). */
export interface ReferralStatus {
  code: string;
  invited: number;
  qualified: number;
  goal: number;
  reward: { claimed_at: string; order_id: string | null } | null;
  reward_product: { id: string; title: string; image: string | null } | null;
}

/** A shop that stocks Wanderling keepsakes (migration 0013). */
export interface Store {
  id: string;
  name: string;
  address: string | null;
  city: string;
  country: string;
  lat: number;
  lng: number;
  url: string | null;
  phone: string | null;
}
