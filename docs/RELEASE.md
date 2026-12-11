# Android and iOS release checklist

## Prerequisites
- Install Node.js 24 LTS and npm.
- Install Android Studio and the Android SDK for Android builds.
- Use macOS with a compatible Xcode release for iOS builds and signing.
- Create developer accounts and app records in Google Play Console and App Store Connect.
- Verify the application identifier `com.mytikstats.app` is available and reserved for this product.

## Local build
```bash
npm install
npm run test
npm run build
npx cap add android
npx cap add ios
npm run cap:sync
```

After native projects have been generated:
- Android: open `android/` in Android Studio, configure signing, test on physical devices, build an Android App Bundle (AAB).
- iOS: open `ios/App/` in Xcode on macOS, configure signing and provisioning, test on physical devices, archive and upload.

## Store submission
- Prepare store listing, screenshots, icon, age rating and support contact.
- Publish a public privacy policy and support page.
- Complete Data Safety / App Privacy declarations based on the shipped binary.
- Test file picker import with several real TikTok exports and large archives.
- Verify offline operation, storage persistence and deletion.
- Complete accessibility, localization and device compatibility checks.

## Not automated by this repository
Developer registration, certificates, provisioning profiles, signing keys, final store review and publication require the owner's accounts and explicit actions. They cannot be completed by a source-code commit alone.
