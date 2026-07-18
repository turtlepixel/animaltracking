// Extends app.json. The Mapbox native SDK is fetched at build time and needs a
// secret download token (sk.…, scope DOWNLOADS:READ). It comes from the
// MAPBOX_DOWNLOAD_TOKEN env var — locally via mobile/.env (gitignored), on EAS
// via a project secret — and must never be committed.
export default ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      '@rnmapbox/maps',
      {
        RNMapboxMapsDownloadToken: process.env.MAPBOX_DOWNLOAD_TOKEN,
      },
    ],
  ],
});
