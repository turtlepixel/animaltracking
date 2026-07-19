# Animal photos (self-hosted)

We **do not hotlink** third-party image hosts — they rate-limit and reject app
image loaders, so photos silently fail to load. Instead we host the images
ourselves in a public **Supabase Storage** bucket (`animal-photos`) and store
those stable URLs in the DB.

`assets/*.jpg` are the source images (committed, ~950 KB total). One photo per
species; every animal of that species uses it.

## Upload / refresh

One-time: put the service key in `supabase/.env` (Dashboard → Project Settings
→ API → `service_role`). This file is gitignored and also unblocks
`tools/fulfillment`.

```
SUPABASE_URL=https://ylieimszldbvcqvggwoy.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role key>
```

Then:

```
cd tools/photos
npm install
node import-photos.mjs
```

This creates the public bucket if needed, uploads every `assets/*.jpg`, and
repoints `species.hero_image` + `animals.hero_image`/`card_art` at the
self-hosted URLs. Reload the app and the photos show. Re-run any time you swap
an image in `assets/`.

To add a species later: drop `assets/<slug>.jpg` in, add a row to the `PHOTOS`
map in `import-photos.mjs` with the species id(s), and re-run.
