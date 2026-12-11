# MyTikStats

**Your TikTok, understood.** MyTikStats is a privacy-first app that turns a user's own TikTok data export into clear personal activity statistics.

- Android and iOS with Capacitor
- French and English
- Local-first import and analysis (no TikTok password, no analytics backend)
- ZIP / JSON / TXT import
- Watch events, unique video links, likes, favorites, comments and activity patterns
- Monthly charts, daily history, personal records and a shareable recap

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm run typecheck
npm test
npm run build
```

## Mobile projects

```bash
npx cap add android
npx cap add ios
npm run cap:sync
```

Android builds require Android Studio and an Android SDK. iOS builds require macOS, Xcode and Apple signing credentials. See [docs/RELEASE.md](docs/RELEASE.md).

## Important data limitations

TikTok exports vary by region, language and export date. The parser is defensive but must be tested against real user-provided archives. The standard watch-history records contain timestamps and video links, not actual per-video watch durations. MyTikStats therefore does **not** invent total watch time. Reposts and reports are shown only when matching records are detected.

## Privacy

The MVP has no backend, account system, ad SDK or telemetry endpoint. Imported activity is processed locally and stored in device browser storage (IndexedDB). Read [docs/PRIVACY.md](docs/PRIVACY.md).

MyTikStats is an independent product and is not affiliated with, endorsed by or sponsored by TikTok.
