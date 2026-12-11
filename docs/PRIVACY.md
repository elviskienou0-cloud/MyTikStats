# Privacy and data handling

## Local-first commitment
The MVP does not include a backend, analytics SDK, advertising SDK, user account or telemetry endpoint. Imported TikTok archives are parsed in the app and analysis results are stored in device browser storage (IndexedDB).

## Data lifecycle
- The user chooses a file through the operating system file picker.
- The archive is read locally in memory.
- Recognized events are stored in the local MyTikStats database.
- The source ZIP is not copied to a remote server.
- The user can delete the local analysis from the app.

## Sensitive content
Comment text may be personal. The dashboard displays aggregate comment counts and does not show comment text. The MVP report exports aggregate statistics only, not raw events.

## Important platform note
WebView storage can be removed by the operating system or by clearing app data. Local-only storage is not a cloud backup. Users should keep their original TikTok export if they want to re-import later.

## Release requirements
Before store submission, complete a privacy and security review of all transitive dependencies, confirm the final app permissions, publish a public privacy policy URL, and fill in Google Play Data Safety and Apple's App Privacy disclosures accurately. Do not claim encryption at rest until a reviewed encryption layer has actually been implemented and tested.
