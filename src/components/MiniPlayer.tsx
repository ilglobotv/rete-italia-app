import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { TrackPlayer, useNowPlaying, useOnPlaybackStateChange } from 'react-native-nitro-player';
import { LIVE_TRACK_ID, playLive } from '@/lib/player';
import { useSettings } from '@/lib/settings';
import { T } from './ui';

/** Follows the listener across tabs while something is loaded. */
export function MiniPlayer() {
  const { colors, t } = useSettings();
  const { currentTrack } = useNowPlaying();
  const { state } = useOnPlaybackStateChange();
  if (!currentTrack || state === 'stopped') return null;
  const playing = state === 'playing' || state === 'buffering';
  const live = currentTrack.id === LIVE_TRACK_ID;
  const toggle = () => (playing ? TrackPlayer.pause() : live ? playLive() : TrackPlayer.play());

  return (
    <View style={[styles.bar, { backgroundColor: colors.panel, borderTopColor: colors.line }]}>
      <Image source={{ uri: currentTrack.artwork ?? undefined }} style={styles.art} />
      <View style={{ flex: 1 }}>
        <T bold numberOfLines={1}>{currentTrack.title}</T>
        <T muted size={13} numberOfLines={1}>{live ? `● ${t('livePill')}` : currentTrack.artist}</T>
      </View>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={playing ? t('pause') : t('play')} hitSlop={10}
        style={[styles.btn, { backgroundColor: colors.greenDark }]}>
        <Ionicons name={playing ? 'pause' : 'play'} size={22} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  art: { width: 40, height: 40, borderRadius: 6, backgroundColor: '#fff' },
  btn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
