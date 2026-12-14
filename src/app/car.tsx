import Ionicons from '@expo/vector-icons/Ionicons';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrackPlayer, useNowPlaying, useOnPlaybackStateChange } from 'react-native-nitro-player';
import { T } from '@/components/ui';
import { useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { LIVE_TRACK_ID, playLive } from '@/lib/player';
import { onAirAndNext } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';

/** Big-button player for phones on a dash mount (cars without CarPlay / Android Auto). Keeps the screen awake. */
export default function CarMode() {
  useKeepAwake();
  const { config, schedule, nowPlaying } = useContent();
  const { t, settings, colors } = useSettings();
  const { state } = useOnPlaybackStateChange();
  const { currentTrack } = useNowPlaying();
  const playing = currentTrack?.id === LIVE_TRACK_ID && (state === 'playing' || state === 'buffering');
  const { current } = onAirAndNext(schedule, config.timeZone);
  const song = nowPlaying.current ? `${nowPlaying.current.artist} – ${nowPlaying.current.title}` : '';

  return (
    <SafeAreaView style={[styles.wrap, { backgroundColor: '#000' }]}>
      <Pressable onPress={() => router.back()} style={styles.exit} accessibilityRole="button" accessibilityLabel={t('exitCar')}>
        <Ionicons name="close" size={36} color="#fff" />
      </Pressable>
      <T bold size={28} style={styles.c}>{current ? pick(settings.lang, current[2], current[4]?.it?.title) : 'Rete Italia'}</T>
      {!!song && <T size={20} style={[styles.c, { color: '#bbb' }]}>{song}</T>}
      <Pressable onPress={() => (playing ? TrackPlayer.pause() : playLive())} accessibilityRole="button" accessibilityLabel={playing ? t('pause') : t('play')}
        style={[styles.play, { backgroundColor: colors.greenDark }]}>
        <Ionicons name={playing ? 'pause' : 'play'} size={110} color="#fff" />
      </Pressable>
      {!!config.studio.phone && (
        <Pressable onPress={() => Linking.openURL(`tel:${config.studio.phone}`)} style={[styles.call, { backgroundColor: colors.red }]} accessibilityRole="button">
          <Ionicons name="call" size={32} color="#fff" />
          <T bold size={24} style={{ color: '#fff' }}>{t('callStudio')}</T>
        </Pressable>
      )}
      <View />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'space-around', padding: 24 },
  exit: { position: 'absolute', top: 50, right: 20, padding: 10, zIndex: 1 },
  c: { color: '#fff', textAlign: 'center' },
  play: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center' },
  call: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 32, borderRadius: 999 },
});
