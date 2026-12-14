import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { T } from '@/components/ui';

/** Full-screen player for video podcast episodes. */
export default function VideoScreen() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const player = useVideoPlayer(url ?? null, (p) => {
    p.showNowPlayingNotification = true;
    p.staysActiveInBackground = false;
    p.play();
  });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
      <View style={styles.top}>
        <T bold numberOfLines={1} style={{ color: '#fff', flex: 1 }}>{title}</T>
        <Pressable onPress={() => router.back()} accessibilityLabel="Close" hitSlop={12}>
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
      </View>
      <VideoView player={player} style={{ flex: 1 }} contentFit="contain" nativeControls allowsPictureInPicture />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ top: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 } });
