import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { TrackPlayer, useNowPlaying, useOnPlaybackProgressChange, useOnPlaybackStateChange } from 'react-native-nitro-player';
import { Button, Card, Chip, Page, T, styles as ui } from '@/components/ui';
import { useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { playEpisode, positions } from '@/lib/player';
import { useSettings } from '@/lib/settings';
import type { Episode } from '@/lib/types';

const mins = (s?: number) => (s ? `${Math.round(s / 60)} min` : '');
const SPEEDS = [0.8, 1, 1.25, 1.5, 2];

export default function PodcastScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { podcasts } = useContent();
  const { t, colors, settings, toggleFollow } = useSettings();
  const podcast = podcasts.find((p) => p.id === id);
  const { currentTrack } = useNowPlaying();
  const { state } = useOnPlaybackStateChange();
  const { position, totalDuration } = useOnPlaybackProgressChange();
  const [saved, setSaved] = useState<Awaited<ReturnType<typeof positions>>>({});
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    positions().then((p) => setSaved({ ...p }));
  }, [currentTrack?.id]);

  if (!podcast) return <Page><T>—</T></Page>;
  const followId = podcast.showId ?? podcast.id;
  const following = settings.follows.includes(followId);
  const title = pick(settings.lang, podcast.title, podcast.titleIt);

  const open = (e: Episode) => {
    if (e.type === 'video') {
      TrackPlayer.pause().catch(() => {});
      router.push({ pathname: '/video', params: { url: e.audioUrl, title: e.title } });
    } else playEpisode(podcast, e);
  };

  return (
    <Page>
      <Stack.Screen options={{ title }} />
      <View style={ui.row}>
        {podcast.image ? <Image source={{ uri: podcast.image }} style={{ width: 96, height: 96, borderRadius: 10 }} /> : null}
        <View style={{ flex: 1, gap: 6 }}>
          <T bold size={19}>{title}</T>
          {!!podcast.author && <T muted size={13}>{podcast.author}</T>}
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            <Chip label={following ? `♥ ${t('following')}` : `♡ ${t('follow')}`} active={following} onPress={() => toggleFollow(followId)} />
            {!!podcast.spotify && <Chip label={t('listenOnSpotify')} onPress={() => Linking.openURL(podcast.spotify!)} />}
          </View>
        </View>
      </View>

      {podcast.episodes.map((e) => {
        const trackId = `ep:${e.id}`;
        const isCurrent = currentTrack?.id === trackId;
        const playing = isCurrent && (state === 'playing' || state === 'buffering');
        const s = saved[trackId];
        return (
          <Card key={e.id}>
            <View style={ui.row}>
              <Pressable onPress={() => (playing ? TrackPlayer.pause() : isCurrent ? TrackPlayer.play() : open(e))} accessibilityRole="button"
                accessibilityLabel={`${playing ? t('pause') : t('play')}: ${e.title}`}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.greenDark, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={playing ? 'pause' : e.type === 'video' ? 'videocam' : 'play'} size={20} color="#fff" />
              </Pressable>
              <View style={{ flex: 1, gap: 2 }}>
                <T bold numberOfLines={2}>{pick(settings.lang, e.title, e.titleIt)}</T>
                <T muted size={13}>
                  {[e.published && new Date(e.published).toLocaleDateString(settings.lang), mins(e.duration),
                    e.type === 'video' ? t('videoEpisode') : '', s?.done ? `✓ ${t('played')}` : s && s.position > 5 ? t('resume') : '']
                    .filter(Boolean).join(' · ')}
                </T>
              </View>
            </View>
            {isCurrent && (
              <>
                <View style={{ height: 4, backgroundColor: colors.panel2, borderRadius: 2 }}>
                  <View style={{ height: 4, width: `${totalDuration ? (position / totalDuration) * 100 : 0}%`, backgroundColor: colors.green, borderRadius: 2 }} />
                </View>
                <View style={[ui.row, { flexWrap: 'wrap' }]}>
                  <Button kind="secondary" label="−15s" accessibilityLabel={t('back15')} onPress={() => TrackPlayer.seek(Math.max(0, position - 15))} />
                  <Button kind="secondary" label="+30s" accessibilityLabel={t('fwd30')} onPress={() => TrackPlayer.seek(position + 30)} />
                  {SPEEDS.map((x) => (
                    <Chip key={x} label={`${x}×`} active={speed === x} onPress={() => { setSpeed(x); TrackPlayer.setPlaybackSpeed(x); }} />
                  ))}
                </View>
              </>
            )}
            {!!e.description && <T muted size={13} numberOfLines={isCurrent ? undefined : 2}>{e.description}</T>}
          </Card>
        );
      })}
    </Page>
  );
}
