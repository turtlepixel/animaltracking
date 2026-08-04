# Wanderwild — mobile app (Expo / React Native)

Cross-platform iOS + Android client: unlock a real tracked animal, follow its journey,
and buy keepsakes **in-app** (physical goods, so no IAP commission — see
[`../docs/CHECKOUT_PLAN.md`](../docs/CHECKOUT_PLAN.md)). Only the pure-digital adoption
stays web-only. Backend design: [`../docs/BACKEND_ARCHITECTURE.md`](../docs/BACKEND_ARCHITECTURE.md).

## Run it
```bash
cd mobile
npm install
cp .env.example .env      # fill EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY from your Supabase project
npm start
```
Open the **Wanderwild dev build** on your phone — native Mapbox and camera mean
**Expo Go will not work**. Full new-machine setup: [`../SETUP.md`](../SETUP.md).

The app signs each visitor in **anonymously** on first launch so `claim_animal()` works
immediately; upgrade to email/Apple/Google later without losing the collection.

## Flow implemented
`welcome → scan / enter code → reveal (weighted random) → journey replay → binder / profile`
plus species guide, shop (browse → buy on web), and account.

- **Scan** uses `expo-camera`; there's a "Simulate a scan" dev shortcut and manual code entry.
  Seed code `WNDR8K4T` claims a sea turtle.
- **Reveal** calls the `claim_animal` RPC and animates the card in.
- **Journey** projects the real track from `get_journey` onto an SVG map with play/scrub.

## Structure
```
app/                 expo-router routes
  index.tsx          welcome
  scan.tsx           QR scan (modal)
  claim.tsx          manual code entry
  reveal.tsx         the reveal moment
  (tabs)/            home · binder · shop · account (+ center scan button)
  animal/[id].tsx    profile
  journey/[id].tsx   map replay
  species/[id].tsx   species guide
  product/[id].tsx   product → buy on web
src/
  supabase.ts, auth.tsx, api.ts, types.ts, theme.ts, rarity.ts, format.ts
  components/        Button, RarityBadge
```

## Notes
- No API keys / native map SDK: the journey map is a stylized SVG projection of real
  lat/lng, matching the prototype and avoiding map-provider setup.
- Product images and animal photos are placeholders pending real assets.
