# MyTikStats — Product specification

## Product
MyTikStats is an independent, local-first analytics app for a person's own TikTok data export. It is not affiliated with TikTok.

## Platforms and languages
- Android and iOS through Capacitor.
- French and English.
- No account required for local analysis.

## User journey
1. Request a copy of personal data in TikTok settings.
2. Import the ZIP archive (or a supported JSON/TXT file).
3. Parse recognized activity sections locally.
4. Review views, unique video links, likes, favorites, comments, shares and activity patterns.
5. Export a JSON report or share a text recap.
6. Delete the local analysis at any time.

## Product rules
- Never fabricate values for unavailable data.
- Distinguish view events from unique video identifiers.
- Repeated views at different timestamps remain separate events.
- Watch duration is not derived from view timestamps.
- Reposts and reports remain unavailable unless matching records are detected.
- "Liked but not favorited" is calculated only for records with a matching video key.
- Every imported archive is treated as untrusted input.

## MVP scope
- ZIP, JSON and basic TXT import.
- Local parsing and analytics.
- Local persistence using IndexedDB via Dexie (Capacitor WebView storage).
- Monthly charts, daily history and weekday patterns.
- French/English interface.
- JSON report export and text sharing when supported.
- Local data deletion.

## Known limitations
TikTok export schemas vary by region, account, language and export date. The parser is defensive but must be validated against real, consented sample exports. Standard watch-history records contain timestamps and video links, not actual per-video watch durations. Total watch time is therefore unavailable in this MVP.
