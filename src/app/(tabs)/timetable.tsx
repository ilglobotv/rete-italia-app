import Ionicons from '@expo/vector-icons/Ionicons';
import NetInfo from '@react-native-community/netinfo';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { TrackPlayer } from 'react-native-nitro-player';
import { AdSlot } from '@/components/AdSlot';
import { Card, Chip, Page, T, styles as ui } from '@/components/ui';
import { catchupKey, useContent } from '@/lib/content';
import { pick } from '@/lib/i18n';
import { playCatchup } from '@/lib/player';
import { addDays, isOnAir, slotsFor, stationDate, stationNow } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';

export default function TimetableScreen() {
  const { schedule, config, catchup } = useContent();
  const { t, days, colors, settings, toggleFollow } = useSettings();
  const now = stationNow(config.timeZone);
  const [day, setDay] = useState(now.day);
  const slots = slotsFor(schedule, day);
  const ymd = stationDate(config.timeZone, day);

  return (
    <Page mrec={false}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d, i) => (
          <Chip key={d} label={i === now.day ? t('today') : d} active={day === i} onPress={() => setDay(i)} />
        ))}
      </ScrollView>
      <T muted size={12}>{t('tz', { tz: config.timeZone })}</T>
      {slots.length === 0 && <T muted>{t('noProg')}</T>}
      {slots.map((s, i) => {
        const extra = s[4];
        const onAir = day === now.day && isOnAir(s, now.minutes);
        const followed = !!extra?.id && settings.follows.includes(extra.id);
        // Replays are kept for 7 days, but the day chips cover Monday to Sunday of this week. So if this
        // week's episode hasn't aired (or finished) yet, offer the same slot from a week earlier: on a Monday,
        // Sunday's chip still reaches yesterday's shows.
        const replay = (!onAir ? catchup.get(catchupKey(ymd, s[0], s[2])) : undefined)
          ?? catchup.get(catchupKey(addDays(ymd, -7), s[0], s[2]));
        const showTitle = pick(settings.lang, s[2], extra?.it?.title);
        const when = `${new Date((replay?.date ?? ymd) + 'T12:00:00Z').toLocaleDateString(settings.lang, { weekday: 'short', day: 'numeric', month: 'short' })}, ${s[0]}`;
        return (
          <View key={i} style={{ gap: 14 }}>
            <Card style={onAir ? { borderColor: colors.green, borderWidth: 2 } : undefined}>
              <View style={[ui.row, { alignItems: 'flex-start' }]}>
                {/* Start over end, so the times never wrap at any text size. */}
                <View style={{ width: 58 * settings.textScale }}>
                  <T bold size={15} style={{ color: extra?.color || colors.text }}>{s[0]}</T>
                  <T muted size={12}>{s[1]}</T>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  {onAir && <T bold size={12} style={{ color: colors.red }}>● {t('onAirNow')}</T>}
                  <T bold>{pick(settings.lang, s[2], extra?.it?.title)}</T>
                  {!!(s[3] || extra?.it?.desc) && <T muted size={14}>{pick(settings.lang, s[3], extra?.it?.desc)}</T>}
                  {!!extra?.presenters?.length && <T muted size={13}>{extra.presenters.join(', ')}</T>}
                  {replay && (
                    <View style={[ui.row, { marginTop: 6 }]}>
                      {!!(replay.audio || replay.video) && (
                        <Chip label={`▶ ${t('catchUp')}`} onPress={() => playCatchup(replay, showTitle, `${t('catchUp')} · ${when}`)} />
                      )}
                      {!!replay.video && (
                        <Chip label={`▶ ${t('watchReplay')}`} onPress={async () => {
                          if (settings.videoWifiOnly && (await NetInfo.fetch()).type === 'cellular') return Alert.alert(t('watch'), t('nWifi'));
                          TrackPlayer.pause().catch(() => {});
                          router.push({ pathname: '/video', params: { url: replay.video!, title: `${showTitle} · ${when}` } });
                        }} />
                      )}
                    </View>
                  )}
                </View>
                {!!extra?.id && (
                  <Pressable onPress={() => toggleFollow(extra.id!)} hitSlop={10} accessibilityRole="button"
                    accessibilityLabel={followed ? t('following') : t('follow')}>
                    <Ionicons name={followed ? 'heart' : 'heart-outline'} size={22} color={colors.red} />
                  </Pressable>
                )}
              </View>
            </Card>
            {i === 2 && <AdSlot kind="mrec" />}
          </View>
        );
      })}
      {slots.length > 0 && slots.length <= 2 && <AdSlot kind="mrec" />}
    </Page>
  );
}
