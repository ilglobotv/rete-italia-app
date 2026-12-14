import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

let started: Promise<boolean> | null = null;

/**
 * Ask for ad consent where the law needs it (Google's consent form, set up in Ad Manager / AdMob → Privacy & messaging),
 * then start the ads SDK. Resolves false when ads must not be requested.
 */
export function startAds() {
  started ??= (async () => {
    try {
      const info = await AdsConsent.gatherConsent();
      if (!info.canRequestAds) return false;
    } catch {
      // No consent message configured yet: carry on with non-personalised ads only.
    }
    await mobileAds().initialize();
    return true;
  })();
  return started;
}
