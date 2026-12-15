# Test builds on your own phones (sideloading)

No app store needed. EAS builds the app in the cloud and gives you a link (and a QR code) to install it. Works from Windows.

## Once

1. Install Node LTS from https://nodejs.org (the CMS needs it too).
2. Get the code: `git clone https://github.com/ilglobotv/rete-italia-app` (or GitHub Desktop), then in that folder:
   ```
   npm install
   npx eas-cli@latest login        # free Expo account
   npx eas-cli@latest init         # creates the Expo project; commit the change it makes
   ```
3. Find your PC's Wi-Fi address (`ipconfig`, the IPv4 line, e.g. 192.168.1.23). Put it in:
   - `eas.json` → `preview` → `EXPO_PUBLIC_CMS_URL`, e.g. `http://192.168.1.23:8080`
   - the CMS: Settings → Public address, same value
   - `.env` (copy `.env.example`) if you use the development build below

## Android

```
npx eas-cli@latest build --profile preview --platform android
```

When it finishes (about 10 to 20 minutes), open the link on the phone, download the APK and install it. Android asks once to allow installs from your browser.

## iPhone

Apple only lets a test build run on iPhones registered to your developer account (up to 100 per year).

```
npx eas-cli@latest device:create      # gives a link: open it on each iPhone to register it
npx eas-cli@latest build --profile preview --platform ios
```

EAS asks for your Apple ID and creates the certificates and an ad hoc profile with those iPhones in it. Open the install link on the iPhone, install, then turn on Settings → Privacy & Security → Developer Mode (the phone restarts once). If you add an iPhone later, run `device:create` again and rebuild.

CarPlay is off in these builds until Apple grants the CarPlay audio entitlement. When it does, change `CARPLAY` to `"1"` in `eas.json` and rebuild.

## Preview or development build?

- **preview**: a normal app with everything inside. Best for trying it out and for other testers. Every code change needs a new build.
- **development**: for working on the code. The app loads its code from your PC (`npm start`, same Wi-Fi), so changes show up instantly. Build it with `--profile development` instead of `preview`.

## What to try

Live listen and watch (switch while playing), lock screen controls, pocket the phone for a few minutes with the screen off, airplane mode on and off while playing (it should reconnect), podcasts, timetable, feedback (check it arrives in the CMS), English/Italiano, and Android Auto on the Desktop Head Unit or in a car.

Push notifications need `eas init` done and, on Android, a Firebase project (see APP-PLAN.md). Everything else works without them.
