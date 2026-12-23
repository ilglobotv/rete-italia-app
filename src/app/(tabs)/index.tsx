import Ionicons from '@expo/vector-icons/Ionicons';
import NetInfo from '@react-native-community/netinfo';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Linking, Pressable, RefreshControl, Share, StyleSheet, View } from 'react-native';
import { TrackPlayer, useNowPlaying, useOnPlaybackStateChange } from 'react-native-nitro-player';
import { AdSlot } from '@/components/AdSlot';
import { LiveVideo } from '@/components/LiveVideo';
import { Button, Card, Chip, Page, T, styles as ui } from '@/components/ui';
import { useContent } from '@/lib/content';
import { songLine } from '@/lib/cover';
import { pick } from '@/lib/i18n';
import { LIVE_TRACK_ID, playLive, setReconnectListener, setSleepTimer, sleepEndsAt } from '@/lib/player';
import { minutesLeft, onAirAndNext } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';

const ROTATE_MS = 8000;
const logo = require('../../../assets/images/logo-512.png');

export default function LiveScreen() {
  const { config, schedule, nowPlaying, demo, loading, refresh } = useContent();
  const { t, colors, settings, toggleFollow } = useSettings();
  const lang = settings.lang;
  const [mode, setMode] = useState<'listen' | 'watch'>('listen');
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [, tick] = useState(0);
  const { state } = useOnPlaybackStateChange();
  const { currentTrack } = useNowPlaying();

  const liveAudio = currentTrack?.id === LIVE_TRACK_ID;
  const audioPlaying = liveAudio && (state === 'playing' || state === 'buffering');
  const playing = mode === 'listen' ? audioPlaying : videoPlaying;

  useEffect(() => {
    setReconnectListener(setReconnecting);
    const id = setInterval(() => tick((n) => n + 1), 30000); // keeps "on air" current
    return () => clearInterval(id);
  }, []);

  const { current, next, nextTomorrow, minutes } = onAirAndNext(schedule, config.timeZone);
  const showId = current?.[4]?.id;
  // Nothing until the timetable has loaded, rather than placeholder text.
  const title = current ? pick(lang, current[2], current[4]?.it?.title) : loading ? '' : 'Rete Italia';
  // Drop lines that only repeat the title (e.g. "Musica Italiana" three times).
  const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const rawDesc = current ? pick(lang, current[3], current[4]?.it?.desc) : '';
  const desc = same(rawDesc, title) ? '' : rawDesc;
  const rawPresenters = current?.[4]?.presenters?.join(', ');
  const presenters = same(rawPresenters, title) || same(rawPresenters, desc) ? '' : rawPresenters;

  async function canPlayVideo() {
    if (!settings.videoWifiOnly) return true;
    const net = await NetInfo.fetch();
    if (net.type === 'cellular') {
      Alert.alert(t('watch'), t('nWifi'));
      return false;
    }
    return true;
  }

  async function togglePlay() {
    if (mode === 'listen') {
      if (audioPlaying) await TrackPlayer.pause();
      else await playLive();
    } else if (videoPlaying) setVideoPlaying(false);
    else if (await canPlayVideo()) setVideoPlaying(true);
  }

  /** Switching while playing carries straight on in the other format. */
  async function switchMode(next: 'listen' | 'watch') {
    if (next === mode) return;
    const wasPlaying = playing;
    if (next === 'watch') {
      if (audioPlaying) await TrackPlayer.pause();
      setMode('watch');
      // The video has no separate play button, so it starts as soon as Watch is chosen.
      if (await canPlayVideo()) setVideoPlaying(true);
    } else {
      setVideoPlaying(false);
      setMode('listen');
      if (wasPlaying) await playLive();
    }
  }

  const sleepOptions: { label: string; minutes: number | null }[] = [
    { label: t('sleepOff'), minutes: null },
    ...[15, 30, 60].map((m) => ({ label: `${m} ${t('min')}`, minutes: m })),
    ...(current ? [{ label: t('sleepEnd'), minutes: minutesLeft(current, minutes) }] : []),
  ];
  // Listen: the player box alternates between the programme on air and the album cover of the song playing.
  const song = songLine(nowPlaying);
  const cover = song && !nowPlaying.override ? nowPlaying.current?.art ?? '' : '';
  const [coverTurn, setCoverTurn] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  const rotating = !!cover && mode === 'listen';
  const showCover = rotating && coverTurn;
  useEffect(() => {
    if (!rotating) return;
    const id = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
        setCoverTurn((c) => !c);
        Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      });
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [rotating, fade]);

  const [sleepChoice, setSleepChoice] = useState<string>(sleepEndsAt ? '' : t('sleepOff'));

  const studio = config.studio;
  const banner = config.banner;

  return (
    <Page mrec={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refresh(); setRefreshing(false); }} />}>
      {demo && <T muted size={12}>{t('demo')}</T>}

      <View style={[ui.row, { justifyContent: 'center' }]}>
        <Chip label={t('listen')} active={mode === 'listen'} onPress={() => switchMode('listen')} />
        <Chip label={t('watch')} active={mode === 'watch'} onPress={() => switchMode('watch')} />
      </View>

      <Card>
        {mode === 'watch' ? (
          // Watch: the video takes the place of the audio player.
          <LiveVideo url={config.liveVideoUrl} playing={videoPlaying} onError={() => setVideoPlaying(false)} />
        ) : (
          <Animated.View style={{ opacity: fade, minHeight: 150, justifyContent: 'center' }}>
            {showCover && cover ? (
              <View style={{ alignItems: 'center', gap: 8 }}>
                <Image source={{ uri: cover }} style={styles.cover} contentFit="cover" accessibilityLabel={song} />
                <T bold size={16} style={{ textAlign: 'center' }}>{song}</T>
              </View>
            ) : (
              <View style={{ gap: 6 }}>
                <View style={ui.row}>
                  <View style={[styles.pill, { backgroundColor: colors.red }]}><T bold size={11} style={{ color: '#fff' }}>● {t('livePill')}</T></View>
                  <T muted size={13}>{t('onAirNow')}</T>
                </View>
                <View style={[ui.row, { alignItems: 'flex-start' }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T bold size={20}>{title}</T>
                    {!!desc && <T muted>{desc}</T>}
                    {!!presenters && <T muted size={13}>{presenters}</T>}
                  </View>
                  {!!showId && (
                    <Pressable onPress={() => toggleFollow(showId)} accessibilityRole="button"
                      accessibilityLabel={settings.follows.includes(showId) ? t('following') : t('follow')} hitSlop={10}>
                      <Ionicons name={settings.follows.includes(showId) ? 'heart' : 'heart-outline'} size={26} color={colors.red} />
                    </Pressable>
                  )}
                </View>
              </View>
            )}
          </Animated.View>
        )}

        {mode === 'watch' ? (
          !!title && <T bold size={16}>{title}</T>
        ) : (
          <View style={[ui.row, { justifyContent: 'center', marginVertical: 8 }]}>
            <Pressable onPress={togglePlay} accessibilityRole="button" accessibilityLabel={playing ? t('pause') : t('play')}
              style={[styles.play, { backgroundColor: colors.greenDark }]}>
              {liveAudio && state === 'buffering' ? <ActivityIndicator color="#fff" size="large" />
                : <Ionicons name={playing ? 'pause' : 'play'} size={40} color="#fff" />}
            </Pressable>
          </View>
        )}
        {reconnecting && <T muted size={13} style={{ textAlign: 'center' }}>{t('nReconnecting')}</T>}
        {!!song && !(showCover && cover) && <T size={14} style={{ textAlign: 'center' }}>♪ {song}</T>}
        {next && (
          <T muted size={13} style={{ textAlign: 'center' }}>
            {t('upNext')}: {next[0]}{nextTomorrow ? ` (${t('tomorrow')})` : ''} · {pick(lang, next[2], next[4]?.it?.title)}
          </T>
        )}
      </Card>

      {/* MREC right under the player, where it's seen without scrolling far. */}
      <AdSlot kind="mrec" />

      {banner && (
        <Pressable disabled={!banner.link} onPress={() => banner.link && Linking.openURL(banner.link)}>
          <Card style={{ backgroundColor: banner.color || colors.panel }}>
            {!!banner.image && <Image source={{ uri: banner.image }} style={{ width: '100%', aspectRatio: 3, borderRadius: 8 }} />}
            <T bold size={17}>{pick(lang, banner.title.en, banner.title.it)}</T>
            {!!banner.sub && <T>{pick(lang, banner.sub.en, banner.sub.it)}</T>}
          </Card>
        </Pressable>
      )}

      {(!!studio.phone || !!studio.sms || !!studio.whatsapp) && (
      <Card>
        <T bold>{t('talkStudio')}</T>
        <View style={[ui.row, { flexWrap: 'wrap' }]}>
          {!!studio.phone && <Button label={t('call')} onPress={() => Linking.openURL(`tel:${studio.phone}`)} />}
          {!!studio.sms && <Button kind="secondary" label={t('text')} onPress={() => Linking.openURL(`sms:${studio.sms}`)} />}
          {!!studio.whatsapp && <Button kind="secondary" label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${studio.whatsapp!.replace(/\D/g, '')}`)} />}
        </View>
      </Card>
      )}

      <Card>
        <T bold>{t('sleep')}</T>
        <View style={[ui.row, { flexWrap: 'wrap' }]}>
          {sleepOptions.map((o) => (
            <Chip key={o.label} label={o.label} active={sleepChoice === o.label}
              onPress={() => {
                setSleepChoice(o.label);
                setSleepTimer(o.minutes, () => setSleepChoice(t('sleepOff')));
              }} />
          ))}
        </View>
      </Card>

      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        <Button kind="secondary" label={t('carMode')} onPress={() => router.push('/car')} />
        <Button kind="secondary" label={t('share')} onPress={() => Share.share({ message: t('shareText', { t: title }) })} />
      </View>

      {nowPlaying.recent.length > 0 && (
        <Card>
          <T bold>{t('recent')}</T>
          {nowPlaying.recent.map((s, i) => (
            <View key={i} style={ui.row}>
              <Image source={s.art ? { uri: s.art } : logo} style={[styles.thumb, { backgroundColor: '#fff' }]} contentFit={s.art ? 'cover' : 'contain'} />
              <View style={{ flex: 1 }}>
                <T size={15} numberOfLines={1}>{s.title}</T>
                <T muted size={13} numberOfLines={1}>{s.artist}</T>
              </View>
            </View>
          ))}
        </Card>
      )}

      {config.reviews.length > 0 && (
        <Card>
          <T bold>{t('reviews')}</T>
          {config.reviews.slice(0, 3).map((r, i) => (
            <View key={i} style={{ gap: 2, marginTop: 4 }}>
              <T size={14}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}  {r.name}</T>
              <T muted size={14}>{r.text}</T>
            </View>
          ))}
        </Card>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  play: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  cover: { width: 200, height: 200, borderRadius: 10 },
  thumb: { width: 48, height: 48, borderRadius: 6 },
});
