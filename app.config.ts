import type { ExpoConfig } from 'expo/config';

// Store identifiers. Change these before the first store build: they can't be changed after release.
const IOS_BUNDLE_ID = process.env.IOS_BUNDLE_ID ?? 'com.reteitalia.app';
const ANDROID_PACKAGE = process.env.ANDROID_PACKAGE ?? 'com.reteitalia.app';

// Google Mobile Ads app IDs. The defaults are Google's public test IDs, which only ever show test ads.
const ADMOB_IOS_APP_ID = process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511';
// CarPlay needs Apple's CarPlay audio entitlement on the developer team. Until Apple grants it, iOS builds
// that ask for it fail to sign, so it is off unless CARPLAY=1 (set it in eas.json once approved).
const CARPLAY = process.env.CARPLAY === '1';

const ADMOB_ANDROID_APP_ID = process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713';

const config: ExpoConfig = {
  name: 'Rete Italia',
  // Must match the project on expo.dev.
  slug: 'il-globo',
  scheme: 'reteitalia',
  // Higher than the old App Store app (2.0), which this one replaces.
  version: '3.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#0c0b0d',
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    supportsTablet: true,
    infoPlist: {
      UIBackgroundModes: ['audio', 'remote-notification'],
      // The live audio is Shoutcast over plain http (http://46.4.40.246:8062/stream), the most reliable source.
      // NSAllowsArbitraryLoadsForMedia lets the player (AVFoundation) load it; every other request still needs https.
      // NSAllowsLocalNetworking lets a development build reach a CMS on the office network.
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoadsForMedia: true,
        NSAllowsLocalNetworking: true,
      },
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    adaptiveIcon: {
      backgroundColor: '#ffffff',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['android.permission.POST_NOTIFICATIONS'],
    predictiveBackGestureEnabled: false,
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 220, backgroundColor: '#ffffff', dark: { backgroundColor: '#0c0b0d' } },
    ],
    [
      // Android: the Shoutcast live audio is plain http.
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
          // R8 (on by default for release builds since SDK 58) can strip the WorkManager/Room database constructor,
          // and the APK then dies at launch before any JS runs. WorkManager comes in through Google Mobile Ads and
          // expo-notifications. Same fix as the Il Globo app (22 Dec 2026).
          extraProguardRules: [
            '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
            '-keep class androidx.work.impl.WorkDatabase_Impl { *; }',
            '-keep class androidx.work.impl.** { *; }',
          ].join('\n'),
        },
      },
    ],
    [
      // Background audio, lock screen and notification controls, Android Auto and CarPlay.
      'react-native-nitro-player',
      {
        android: { androidAutoEnabled: true, voiceSearchEnabled: true, castEnabled: true },
        ios: { carPlayEnabled: CARPLAY, castEnabled: true },
      },
    ],
    ['expo-video', { supportsBackgroundPlayback: true, supportsPictureInPicture: true }],
    [
      'expo-notifications',
      { icon: './assets/images/notification-icon.png', color: '#00a651', defaultChannel: 'default' },
    ],
    [
      'react-native-google-mobile-ads',
      {
        iosAppId: ADMOB_IOS_APP_ID,
        androidAppId: ADMOB_ANDROID_APP_ID,
        delayAppMeasurementInit: true,
        userTrackingUsageDescription:
          'This lets Rete Italia show ads that are more relevant to you. The radio is free either way.',
      },
    ],
    'expo-localization',
  ],
  experiments: { typedRoutes: true },
  extra: {
    // The project on expo.dev (EAS builds and push tokens need it).
    eas: { projectId: 'ce0b47e9-8a14-47cf-bf44-8bddea0f5385' },
  },
};

export default config;
