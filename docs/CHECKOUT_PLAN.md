# In-App Checkout Plan (Wanderling)

Status: PLAN — not yet built. Assumptions locked with the user:
**Stripe · worldwide · self-fulfill to start · digital-adoption stays web-only.**

---

## 1. The flow (Fahlo-style, in-app)

```
Shop tab → tap a product → product page (pick variant/colour, qty)
  → "Adopt / Buy" → Stripe Payment Sheet (Apple Pay / Google Pay / card)
  → payment succeeds
     → order created (server)
     → a unique claim code is allocated for the product
     → INSTANT in-app reveal of the animal (digital)   ← see Decision A
     → confirmation + code emailed
  → keepsake (bracelet/card/…) ships later with that code's QR printed on it
     (scanning it afterwards just opens the already-owned animal)
```

Retail/gift path is unchanged: a QR on a physically-sold product is an
**unclaimed** code → the recipient scans → reveal. Both paths use the same
`claim_codes` table; the only difference is *when* the code gets claimed.

---

## 2. Compliance recap (why this is allowed)

- **Physical products** (bracelet, plush, card, pin, tote, bottle) → Apple/Google
  **forbid** their IAP and take **no commission**. We use Stripe's native payment
  sheet in-app. ✅ This is what Fahlo/Amazon/Nike do.
- **Digital Adoption** (no physical item) → selling it *in-app* would trigger
  Apple's 30% IAP rule. So it stays **web-only** for now (or is hidden in the app).
  The app only ever charges for orders that include a physical item.

---

## 3. Decisions to confirm

**Decision A — when does the animal unlock for an in-app purchase?**
- ⭐ **Recommended: instant.** On payment success, allocate a code AND immediately
  claim it for the buyer → they get the reveal right away; the keepsake ships as
  the collectible. Best UX (they paid, they want their animal now).
- Alternative: wait for the physical QR to arrive and scan it. Preserves the
  "scan moment" but makes a paying customer wait days. Not recommended for in-app.

**Decision B — variants.** Bracelet colours are cosmetic (they don't change which
animal you get — that's still random within the product's species/category).
Confirm colours are purely a physical SKU choice. (Assumed yes.)

**Decision C — guest checkout vs account.** MVP: the anonymous user already has an
identity; capture email + shipping at checkout, attach to that user. A real
login (email/Apple/Google) can come later without losing the order history.

---

## 4. Data model additions (new migration)

Existing tables reused: `products`, `claim_codes`, `adoptions`, `animals`.

```
orders
  id uuid pk
  user_id uuid            -- auth.uid() of buyer
  email text              -- receipt / code delivery
  status text             -- 'pending' | 'paid' | 'shipped' | 'cancelled' | 'refunded'
  currency text
  subtotal_cents int
  shipping_cents int
  tax_cents int
  total_cents int
  stripe_payment_intent text unique
  shipping_name text
  shipping_addr jsonb     -- line1/line2/city/region/postal/country
  created_at, updated_at

order_items
  id uuid pk
  order_id uuid fk
  product_id uuid fk
  variant text            -- chosen colour, nullable
  qty int
  unit_price_cents int
  claim_code_id uuid fk   -- the code allocated for this item (nullable until paid)

-- claim_codes already exists; we INSERT a fresh row per purchased physical unit,
-- constrained to the product's unlock_species_id / unlock_category.
```

RLS: a user can read their own `orders`/`order_items`; **writes happen only via
server (service role) in the webhook** — clients never write orders directly.

---

## 5. Server pieces (Supabase Edge Functions)

Two Deno Edge Functions (deployed to the same Supabase project):

1. **`create-payment-intent`** (called by the app)
   - Input: cart (product ids + variants + qty), shipping address.
   - Recompute prices **server-side** from the `products` table (never trust the
     client), add shipping + Stripe Tax, create a Stripe PaymentIntent.
   - Create an `orders` row (status `pending`) + `order_items`.
   - Return the PaymentIntent **client secret** to the app.

2. **`stripe-webhook`** (called by Stripe)
   - Verify the Stripe signature (shared secret).
   - On `payment_intent.succeeded`:
     - mark order `paid`
     - for each physical item: `INSERT` a unique `claim_codes` row (constrained
       to the product's species/category), link it to the `order_item`
     - **Decision A**: immediately `INSERT` an `adoptions` row for the buyer
       (reuse the assignment logic from `claim_animal`) → instant reveal
     - send the confirmation email + code (Resend/Postmark/Supabase email)
   - Idempotent on `stripe_payment_intent` (webhooks can fire twice).

Secrets (Stripe secret key, webhook signing secret, email API key) live in
**Supabase function secrets**, never in the app bundle.

---

## 6. App (React Native) pieces

- Add `@stripe/stripe-react-native` (native module → **another EAS dev build**).
- Wrap the app in `<StripeProvider publishableKey=…>` (pk is safe in the bundle).
- **Product page**: variant/colour picker, quantity, price, "Adopt" button.
- **Checkout screen**: shipping-address form → call `create-payment-intent` →
  present `PaymentSheet` (Apple Pay / Google Pay / card) → on success route to the
  reveal (Decision A) or an order-confirmation screen.
- **Orders** in the account tab: list past orders + their codes/status.

> Note: adding Stripe's native SDK means one more **EAS dev build** (like Mapbox),
> and eventually a rebuild for store submission. Plan the build in with it.

---

## 7. Shipping, tax, worldwide

- **Stripe Tax** auto-calculates tax at checkout by destination; we store the tax
  line on the order. Register for tax numbers only once thresholds are crossed.
- **Shipping**: flat rate per zone for MVP (e.g. domestic / EU / rest-of-world),
  configurable; refine later. Digital Adoption = no shipping (web-only anyway).
- **Worldwide**: enabled from day one; physical shipping offered where economical,
  digital unlock available everywhere.

---

## 8. Fulfillment (self-fulfill MVP)

- A simple **admin view of paid orders** (even Supabase Studio to start) showing
  item, variant, address, and the allocated code.
- You print the **QR card for that code**, pack it with the product, ship it, and
  mark the order `shipped` (optionally add a tracking number → email the buyer).
- Later: print-on-demand (cards) or a 3PL; the data model already supports it.

---

## 9. Build order (each step shippable)

1. **Data model** migration (`orders`, `order_items`, RLS) + patch SQL.
2. **`create-payment-intent`** Edge Function (server-priced) + **`stripe-webhook`**
   (order paid → code allocation → instant adoption → email). Test with Stripe CLI.
3. **App**: StripeProvider + product variant UI + checkout screen + PaymentSheet.
   → new EAS dev build (Stripe native module).
4. **Orders** list in account tab; **order-confirmation / reveal** on success.
5. **Fulfillment** admin view + `shipped` flow.
6. Polish: Apple Pay / Google Pay config, error/edge cases, refunds.

Steps 1–2 are backend (Fable design + cheap-agent groundwork). Step 3 needs the
EAS rebuild. Nothing here is throwaway.

---

## 10. What the user must do (account-bound)

- **Create a Stripe account** (test mode is fine to start). Provide:
  - Publishable key `pk_test_…` → app `.env` (`EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`)
  - Secret key `sk_test_…` → **Supabase function secret** (never in the app)
  - After the webhook is deployed: the **webhook signing secret** `whsec_…`
- Decide an **email sender** (domain for Resend/Postmark) for codes/receipts.
- Confirm Decisions A/B/C above.
