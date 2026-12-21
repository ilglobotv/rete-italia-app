# Rete Italia app: plan for CarPlay, Android Auto, push and the stores

14 December 2026. Companion to `README.md`.

## Where things stand

The app is scaffolded and every screen from the web prototype is built: Live (listen / watch), Podcasts, Timetable, Community, Feedback, Settings and Car mode, in English and Italian, reading the CMS feeds. It type-checks, lints clean, bundles for iOS and Android, and `expo prebuild` generates both native projects with CarPlay, Android Auto, background audio and push switched on.

**Not yet run on a phone.** That needs the Expo account and a first development build (below). The real streams couldn't be reached from the build machine, so they're untested here.

## How each native feature works

### Android Auto

- The audio engine (`react-native-nitro-player`) exposes a media browser service, which is what Android Auto uses for audio apps. The config plugin adds it, the `automotive_app_desc.xml` and the Assistant "play Rete Italia" intent.
- Car screen: **Live radio** at the top, then **Podcasts** → one entry per show → its episodes. Built in `src/lib/car.ts`, refreshed whenever the CMS content or language changes.
- Show and song show on the car display, updated from the timetable and `nowplaying.json`.
- No video in the car: Android Auto and CarPlay don't allow it while driving.
- Testing: Google's **Desktop Head Unit** (in Android Studio's SDK Manager) runs Android Auto on a PC with a USB phone. No car needed.
- Store review: Google checks Android Auto apps against its [car app quality guidelines](https://developer.android.com/docs/quality-guidelines/car-app-quality) on submission. The Play listing has to opt in to Android Auto under Advanced settings → Form factors.

### Apple CarPlay

- Same layout as Android Auto: a **Live** tab and a **Podcasts** tab, with Apple's Now Playing screen. Uses the `com.apple.developer.carplay-audio` entitlement and a CarPlay scene (both added by the plugin).
- **Needs Apple's approval first.** The entitlement is requested per Apple developer team through Apple's [CarPlay entitlement request](https://developer.apple.com/documentation/carplay/requesting-carplay-entitlements). Recent developer-forum reports put the wait at one to several weeks. Until it's granted, iOS builds have to leave CarPlay off (set `carPlayEnabled: false` in `app.config.ts`) or signing fails.
- Testing: the CarPlay Simulator (part of Xcode's additional tools) needs a Mac; otherwise a car or head unit with CarPlay.

### Push notifications

- The app gets an Expo push token and registers it with the CMS (`POST /api/devices`) with its language, followed shows and whether it wants station news. It unregisters when the listener turns notifications off.
- The CMS sends through Expo's push service, which forwards to Apple (APNs) and Google (FCM). Kinds planned in the CMS: a followed show is starting, a new episode of a followed show, station alerts. `data.link` opens Live, Podcasts, Timetable, Community or a web page.
- One-time setup: `eas init` (project ID), an **APNs key** for iOS (EAS creates and stores it when you run `eas credentials` with the Apple account) and a **Firebase project** for Android (download `google-services.json` into the repo and upload the FCM V1 service-account key to EAS).

### Background audio and the streams

- **Listen plays the Shoutcast stream** `http://46.4.40.246:8062/stream`, the most reliable source (Julius, 21 Dec 2026). If it fails, the app retries and alternates with the HTTPS CloudFront audio (`Live_aac128.m3u8`), so one source being down doesn't stop the radio. Pressing play, or the phone coming back online, starts from Shoutcast again.
- **Watch** plays the CloudFront video `Live.m3u8` (720/540/408p).
- **iPhone and plain http:** the app sets `NSAllowsArbitraryLoadsForMedia`, which lets the audio player load http streams while every other request still needs https. Apple accepts this for streaming apps; if review asks, the reason is "live radio stream served only over http by the broadcaster's Shoutcast server". An https address on the Shoutcast server would remove the exception.
- The website's App admin can change the audio address; a bare Shoutcast address gets `/stream` added. Video must be https.
- The HLS window is only about 58 seconds, so there is no live rewind; catch-up covers the last 7 days.
- Android allows cleartext traffic for the same reason.

## What Julius needs to do

| # | What | Why | Cost / time |
|---|---|---|---|
| 1 | **Apple Developer Program** account, ideally as an organisation (needs a D-U-N-S number for the station or company) | iOS builds, TestFlight, App Store, push, CarPlay | US$99 a year; D-U-N-S lookup can take a few days |
| 2 | **Request the CarPlay audio entitlement** once the Apple account exists | CarPlay won't build without it | Free; one to several weeks |
| 3 | **Google Play Console** account (organisation) | Android release, Android Auto | US$25 once |
| 4 | **Tell us the current Android app's package name and who owns its Play account** | If the new app should replace the existing Rete Italia app in place (same listing, same users, auto-update), it must use the same package name and be signed with the same key (or via Play App Signing on that account) | — |
| 5 | **Expo account** (free) and run `eas init`, or add me as a collaborator | Cloud builds for both platforms, push service | Free tier is enough to start |
| 6 | **Firebase project** for Android push | FCM | Free |
| 7 | **Google Ad Manager**: network code, ad unit codes for leaderboard and MREC, and the app IDs for iOS and Android; set up the consent message under Privacy & messaging | Real ads and consent | — |
| 8 | **Privacy policy URL** and support email | Both stores require them | — |
| 9 | Decide on rewind / catch-up for the stream (MediaPackage time-shift or an S3 recorder) | Pause, restart show and catch-up | AWS costs |
| 10 | Studio phone, SMS and WhatsApp numbers (in the CMS) | Talk to the studio buttons, Car mode | — |

## Next steps on our side

1. First development build on Android (no approvals needed), test live audio, video, lock screen and Android Auto on the Desktop Head Unit.
2. Connect to the CMS on the office network once it's running; check the five feeds, feedback and device registration end to end.
3. iOS development build once the Apple account exists; CarPlay once the entitlement arrives.
4. Store listings, screenshots (the prototype screenshots are a starting point), TestFlight and Play internal testing.
5. Backend: hosted on the website (decided 15 Dec 2026). The app reads `https://reteitalia.com.au/api/app` once the website change is deployed; `eas.json` preview and production builds already point there.

## Library choices

- **Audio: `react-native-nitro-player`** (MIT, active, last release 30 Nov 2026). Chosen because it does background audio, lock screen, Chromecast, Android Auto *and* CarPlay with an Expo config plugin. The better-known `react-native-track-player` v5 (`@rntp/player`) now needs a paid commercial licence and its README lists Android Auto but not CarPlay. `expo-audio` has lock-screen controls but no car support.
- **Video: `expo-video`** (HLS, picture in picture).
- **Push: `expo-notifications`** with Expo's push service, matching what the CMS sends.
- **Ads: `react-native-google-mobile-ads`** (Ad Manager banners and Google's consent form).
