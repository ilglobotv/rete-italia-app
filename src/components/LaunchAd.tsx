import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AdEventType, AppOpenAd } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { startAds } from '@/lib/ads';
import { useContent } from '@/lib/content';
import { finishLaunch, firstLaunchThisRun } from '@/lib/launch';
import { useSettings } from '@/lib/settings';
import { load, save } from '@/lib/storage';
import { gamVideoTag, loadVast, ping, type VastAd } from '@/lib/vast';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Longest the listener waits from launch for an ad to start, before the app opens without it. */
const MAX_WAIT_MS = 6000;
/** Google Play: full-screen ads must be closeable within 15 seconds. */
const MAX_SKIP_SECONDS = 15;

type Phase = 'waiting' | 'video' | 'done';

/**
 * What the listener sees when the app opens from scratch, before the app itself:
 * 1. A video ad from Ad Manager (ads.launchVideoUnit, default 'video400', the video slot ilglobo.com plays),
 *    every cold start, with Skip after ads.launchVideoSkipSeconds (15 at most, Google Play's limit).
 * 2. If there is no video ad to show, Google's "app open" ad from ads.units.launch: never on the very first launch
 *    (that's when the consent form shows), at most once every ads.launchEveryHours (default 4).
 * Either way the app opens anyway if nothing has started within 6 seconds. The radio's auto-start waits for this.
 */
export function LaunchAd() {
  const { config, configReady } = useContent();
  const { colors } = useSettings();
  // Once per cold start: not again when the screen is rebuilt or the app comes back from the background.
  const [phase, setPhaseState] = useState<Phase>(() => (firstLaunchThisRun() ? 'waiting' : 'done'));
  const [house, setHouse] = useState<{ ad: VastAd; skipAfter: number } | null>(null);
  const phaseRef = useRef<Phase>(phase);
  const started = useRef(false);
  const setPhase = (p: Phase) => {
    if (phaseRef.current === 'done') return;
    phaseRef.current = p;
    setPhaseState(p);
    if (p === 'done') finishLaunch();
  };

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => phaseRef.current === 'waiting' && setPhase('done'), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phaseRef.current !== 'waiting' || !configReady || started.current) return;
    started.current = true;
    const { networkCode, units, launchEveryHours = 4, launchVideoUnit = 'video400', launchVideoTag, launchVideoSkipSeconds } = config.ads;
    let unsubscribe = () => {};
    (async () => {
      const seenBefore = await load<boolean>('launchedBefore', false);
      save('launchedBefore', true);

      // 1. Ad Manager video (VAST), every cold start.
      const tag = launchVideoTag || (networkCode && launchVideoUnit ? gamVideoTag(networkCode, launchVideoUnit, 'https://reteitalia.com.au/') : '');
      if (tag) {
        const ad = await loadVast(tag).catch(() => null);
        if (phaseRef.current !== 'waiting') return;
        if (ad) {
          const wanted = launchVideoSkipSeconds ?? MAX_SKIP_SECONDS; // the station decides, not the ad's own skip offset
          setHouse({ ad, skipAfter: Math.min(Math.max(wanted, 0), MAX_SKIP_SECONDS) }); // moves to 'video' once it plays
          return;
        }
      }

      // 2. Ad Manager "app open".
      if (!networkCode || !units.launch || !seenBefore) return setPhase('done');
      const last = await load<number | null>('launchAdAt', null);
      if (last && Date.now() - last < launchEveryHours * 3600 * 1000) return setPhase('done');
      if (!(await startAds())) return setPhase('done');
      const ad = AppOpenAd.createForAdRequest(`/${networkCode}/${units.launch}`);
      unsubscribe = ad.addAdEventsListener(({ type }) => {
        if (type === AdEventType.LOADED) {
          if (phaseRef.current !== 'waiting') return; // too late: the app has already opened
          save('launchAdAt', Date.now());
          setPhase('video');
          ad.show().catch(() => setPhase('done'));
        } else if (type === AdEventType.CLOSED || type === AdEventType.ERROR) setPhase('done');
      });
      ad.load();
    })().catch(() => setPhase('done'));
    return () => unsubscribe();
  }, [configReady, config.ads]);

  if (phase === 'done') return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: house ? '#000' : colors.bg }]}>
      {house ? (
        <VideoAdPlayer
          ad={house.ad}
          skipAfter={house.skipAfter}
          onStarted={() => phaseRef.current === 'waiting' && setPhase('video')}
          onDone={() => setPhase('done')}
        />
      ) : (
        <Image source={require('../../assets/images/logo-wide.png')} style={{ width: 240, height: 111 }} contentFit="contain" />
      )}
    </View>
  );
}

function VideoAdPlayer({ ad, skipAfter, onStarted, onDone }: { ad: VastAd; skipAfter: number; onStarted: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const fired = useRef(new Set<string>());
  const once = (event: string) => {
    if (fired.current.has(event)) return;
    fired.current.add(event);
    ping(ad.beacons[event]);
  };
  const player = useVideoPlayer(ad.mediaUrl, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });

  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    if (isPlaying && !playing) {
      setPlaying(true);
      once('impression');
      once('creativeView');
      once('start');
      onStarted();
    }
  });
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    setElapsed(currentTime);
    const d = player.duration || ad.duration || 0;
    if (d > 0) {
      if (currentTime >= d * 0.25) once('firstQuartile');
      if (currentTime >= d * 0.5) once('midpoint');
      if (currentTime >= d * 0.75) once('thirdQuartile');
    }
  });
  useEventListener(player, 'playToEnd', () => {
    once('complete');
    onDone();
  });
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') {
      once('error');
      onDone();
    }
  });

  const skip = () => {
    once('skip');
    player.pause();
    onDone();
  };
  const open = () => {
    if (!ad.clickThrough) return;
    once('click');
    Linking.openURL(ad.clickThrough).catch(() => {});
  };
  const left = Math.ceil(skipAfter - elapsed);
  return (
    <>
      <Pressable style={StyleSheet.absoluteFill} disabled={!ad.clickThrough} onPress={open} accessibilityRole={ad.clickThrough ? 'link' : undefined}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />
      </Pressable>
      <Text style={[styles.label, { top: insets.top + 12 }]}>Ad</Text>
      {playing && (
        <Pressable onPress={left <= 0 ? skip : undefined} disabled={left > 0} accessibilityRole="button"
          style={[styles.skip, { bottom: insets.bottom + 32 }]}>
          <Text style={styles.skipText}>{left > 0 ? `${left}` : 'Skip ›'}</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', zIndex: 100, elevation: 100 },
  skip: { position: 'absolute', right: 20, backgroundColor: 'rgba(0,0,0,0.65)', borderColor: 'rgba(255,255,255,0.6)', borderWidth: 1,
    borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, minWidth: 48, alignItems: 'center' },
  label: { position: 'absolute', left: 16, color: '#fff', fontSize: 12, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, overflow: 'hidden' },
  skipText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
