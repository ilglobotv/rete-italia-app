import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

/** Live HLS video. Picture-in-picture and fullscreen come from the native controls. */
export function LiveVideo({ url, playing, onError }: { url: string; playing: boolean; onError?: () => void }) {
  const player = useVideoPlayer({ uri: url, contentType: 'hls' }, (p) => {
    p.staysActiveInBackground = false;
    p.showNowPlayingNotification = false;
  });
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') onError?.();
  });
  useEffect(() => {
    if (playing) {
      // Reload so playback starts at the live edge every time, like the radio stream.
      player.replace({ uri: url, contentType: 'hls' });
      player.play();
    } else player.pause();
  }, [playing, player, url]);
  return (
    <View style={styles.box}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" allowsPictureInPicture nativeControls />
    </View>
  );
}

const styles = StyleSheet.create({ box: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', borderRadius: 12, overflow: 'hidden' } });
