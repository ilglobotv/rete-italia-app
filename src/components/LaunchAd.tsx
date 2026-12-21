import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AdEventType, AppOpenAd } from 'react-native-google-mobile-ads';
import { startAds } from '@/lib/ads';
import { useContent } from '@/lib/content';
import { useSettings } from '@/lib/settings';
import { load, save } from '@/lib/storage';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Longest the listener waits for the ad, from launch, before the app opens without it. */
const MAX_WAIT_MS = 5000;

/**
 * Full-screen ad (video or image) when the app opens, from the Ad Manager unit in config ads.units.launch.
 * Google's "app open" format, which is the one its policies allow at launch. Never on the very first launch
 * (that's when the consent form shows), at most once every `ads.launchEveryHours` (default 4), and skipped
 * if it isn't ready within 5 seconds. Shows the logo on a brand background while it loads.
 */
export function LaunchAd() {
  const { config, loading } = useContent();
  const { colors } = useSettings();
  const [done, setDoneState] = useState(false);
  const doneRef = useRef(false);
  const started = useRef(false);
  const setDone = (v: boolean) => {
    doneRef.current = v;
    setDoneState(v);
  };

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => setDone(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (done || loading || started.current) return;
    started.current = true;
    const { networkCode, units, launchEveryHours = 4 } = config.ads;
    let unsubscribe = () => {};
    (async () => {
      const last = await load<number | null>('launchAdAt', null);
      const seenBefore = await load<boolean>('launchedBefore', false);
      save('launchedBefore', true);
      if (!networkCode || !units.launch || !seenBefore) return setDone(true);
      if (last && Date.now() - last < launchEveryHours * 3600 * 1000) return setDone(true);
      if (!(await startAds())) return setDone(true);
      const ad = AppOpenAd.createForAdRequest(`/${networkCode}/${units.launch}`);
      unsubscribe = ad.addAdEventsListener(({ type }) => {
        if (type === AdEventType.LOADED) {
          if (doneRef.current) return; // too late: the app has already opened
          save('launchAdAt', Date.now());
          ad.show().catch(() => setDone(true));
        } else if (type === AdEventType.CLOSED || type === AdEventType.ERROR) setDone(true);
      });
      ad.load();
    })().catch(() => setDone(true));
    return () => unsubscribe();
  }, [done, loading, config.ads]);

  if (done) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: colors.bg }]}>
      <Image source={require('../../assets/images/logo-wide.png')} style={{ width: 240, height: 111 }} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({ cover: { alignItems: 'center', justifyContent: 'center', zIndex: 100, elevation: 100 } });
