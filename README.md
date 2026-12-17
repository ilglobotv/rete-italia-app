# Rete Italia app (React Native)

The store version of the Rete Italia radio app for iPhone and Android, with Apple CarPlay, Android Auto and push notifications. The web prototype (`../index.html` in the project files) is the spec; this app has the same tabs and features.

Built with Expo SDK 58 (React Native 0.88) and **development builds**. Expo Go can't run it, because the audio engine, CarPlay, Android Auto and ads are native code.

## What's in it

| Area | How |
|---|---|
| Live radio | `react-native-nitro-player` (MIT). Background audio, lock screen and notification controls, headset buttons, Chromecast/AirPlay, Android Auto and CarPlay from one player. Always reconnects to "now" on play; retries after 2, 4, 8, 16, 30, 30 s and when the phone comes back online. Show and song go to the lock screen and the car display. |
| Live video | `expo-video`, HLS. Listen / Watch switch carries on playing in the other format. Video on Wi-Fi only by default. Picture in picture. |
| Podcasts | From the CMS `podcasts.json` (synced from Megaphone). Followed shows first with a "New" badge, resume where you left off, −15/+30 s, speed 0.8–2×, video episodes in a full-screen player, Listen on Spotify. Audio episodes also appear in Android Auto and CarPlay. |
| Timetable | Day picker, "Today" and "On air" in station time (`Australia/Melbourne`), follow a show, Italian titles and presenters. Finished shows from the last 7 days get **Catch up** (audio) and **Watch** (video) buttons, from the catch-up job's `index.json`; Android Auto and CarPlay get a Catch up list too. |
| Community | Notices from the CMS, pinned first. |
| Feedback | Name, email, topic, 1–5 stars, message; posts to `/api/app/feedback` on the website with the honeypot field. |
| Settings | English / Italiano (defaults to the phone's language), text size, dark / light / match device, video on Wi-Fi only, autoplay, notifications. |
| Car mode | Big-button player that keeps the screen awake, for phones on a dash mount in cars without CarPlay / Android Auto. |
| Push | `expo-notifications` through Expo's push service (APNs + FCM). The device registers with `/api/app/devices` on the website with its language and followed shows. Tapping a notification opens the tab in `data.link`. |
| Ads | Google Ad Manager through `react-native-google-mobile-ads`: leaderboard (320×50, 728×90 on tablets) and MREC (300×250). Google's consent form runs first. Without a network code the app shows sized placeholders in demo mode and nothing otherwise. |

## Content: the website backend

Everything the station edits comes from the Rete Italia website's API (`https://reteitalia.com.au/api/app`, code in `backend/routes/app_feed.py` of `ilglobotv/reteitalia20260109`). The timetable is the website's palinsesto, read live; notices, push, feedback, podcasts curation, banner and ads are edited at `https://reteitalia.com.au/admin/app`. Feeds:

| Feed | Used for |
|---|---|
| `/feed/config.json` | Stream URLs, studio numbers, ads, home banner, approved reviews, endpoints |
| `/feed/schedule.json` | Timetable, On air, Up next |
| `/feed/notices.json` | Community tab |
| `/feed/podcasts.json` | Podcasts tab, Android Auto, CarPlay |
| `/feed/nowplaying.json` | Song now and recently played (polled every 20 s while the app is open) |

Set the backend address in `.env` (copy `.env.example`): `https://reteitalia.com.au/api/app`. To test against the website backend running on a PC, use that PC's **network address** (for example `http://192.168.1.10:8001/api/app`), because on a phone `localhost` means the phone. Leave it empty to run on the built-in sample content. The last good copy of every feed is kept on the phone, so the app still works offline or while the CMS is down. The live stream URLs are built in as defaults, so the radio plays even before the CMS is reachable.

## Run it

Prerequisites: Node 20+, a free Expo account, and either a phone or an emulator. No Mac is needed for builds: EAS builds iOS in the cloud.

```bash
npm install
cp .env.example .env            # then set EXPO_PUBLIC_CMS_URL
npx eas-cli@latest login
npx eas-cli@latest init         # once: creates the Expo project and its ID (needed for push)
npx eas-cli@latest build --profile development --platform android   # or ios
# install the build on the phone from the link EAS gives you, then:
npm start
```

On a PC with Android Studio you can also run `npx expo run:android` straight onto an emulator or a USB phone.

Checks: `npm run typecheck` and `npm run lint`.

## Layout

```
src/app/            screens (Expo Router): (tabs)/index = Live, podcasts, timetable, community, feedback;
                    podcast/[id], video, settings, car
src/components/     AdSlot, MiniPlayer, LiveVideo, AppBridge (keeps player, car screens and push in step), ui
src/lib/            player (audio engine), car (Android Auto + CarPlay screens), push, content (CMS feeds),
                    settings, schedule, i18n (EN/IT), demo (sample content), config (defaults, brand colours)
app.config.ts       app name, IDs, permissions, CarPlay / Android Auto / background audio / ATS settings
eas.json            build profiles (development, preview, production)
```

`ios/` and `android/` are generated by `expo prebuild` from `app.config.ts`. Don't edit them by hand.

## Before the first store build

For test builds on your own phones see [SIDELOAD.md](SIDELOAD.md). For the stores see [APP-PLAN.md](APP-PLAN.md): accounts, store IDs, CarPlay entitlement, push keys, Ad Manager IDs and the open questions.
