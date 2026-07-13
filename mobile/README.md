# Wanderwild — mobile app (Expo / React Native)

Cross-platform iOS + Android client. The app is a **free unlock + tracking** experience;
all purchases happen on the web (see [`../docs/BACKEND_ARCHITECTURE.md`](../docs/BACKEND_ARCHITECTURE.md)).

## Run it
```bash
cd mobile
npm install
cp .env.example .env      # fill EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY from your Supabase project
npm start                 # then press i (iOS), a (Android), or scan with Expo Go
```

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
