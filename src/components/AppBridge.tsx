import NetInfo from '@react-native-community/netinfo';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { useContent } from '@/lib/content';
import { updateCarScreens } from '@/lib/car';
import { songLine } from '@/lib/cover';
import { pick } from '@/lib/i18n';
import { playLive, prepareCatchupWeek, prepareLive, preparePodcasts, reconnectNow, setLiveMetadata } from '@/lib/player';
import { launchDone } from '@/lib/launch';
import { openNotificationLink, syncPushRegistration } from '@/lib/push';
import { onAirAndNext } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';

let autoStarted = false;

/** Keeps the player, car screens and push registration in step with the CMS content and settings. Renders nothing. */
export function AppBridge() {
  const { config, podcasts, schedule, nowPlaying, catchup } = useContent();
  const { settings, ready } = useSettings();
  const lang = settings.lang;
  const onAir = onAirAndNext(schedule, config.timeZone).current;
  const onAirTitle = onAir ? pick(lang, onAir[2], onAir[4]?.it?.title) : '';

  // Player playlists + Android Auto / CarPlay browse screens.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await prepareLive(config.liveAudioUrl, config.liveAudioBackupUrl);
      // Start the radio by itself once per app launch (Settings → Play the radio when the app opens).
      if (!autoStarted && ready && settings.autoplayLive) {
        autoStarted = true;
        // After any launch ad, so the radio and the ad don't play over each other.
        launchDone.then(() => playLive()).catch(() => {});
      }
      await preparePodcasts(podcasts);
      await prepareCatchupWeek([...catchup.values()], (x) => ({
        title: pick(lang, x.title, x.titleIt),
        subtitle: new Date(x.date + 'T12:00:00Z').toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + x.from,
      }));
      if (!cancelled) updateCarScreens(podcasts, lang, onAirTitle);
    })().catch((e) => console.warn('Player setup failed', e));
    return () => {
      cancelled = true;
    };
  }, [ready, settings.autoplayLive, config.liveAudioUrl, config.liveAudioBackupUrl, podcasts, catchup, lang, onAirTitle]);

  // Lock screen / car display: song when the station sends one, otherwise the show on air.
  useEffect(() => {
    const song = songLine(nowPlaying);
    const art = song && !nowPlaying.override ? nowPlaying.current?.art ?? '' : '';
    setLiveMetadata(song || onAirTitle || 'Rete Italia', song ? onAirTitle || 'Rete Italia' : 'Rete Italia', art).catch(() => {});
  }, [nowPlaying, onAirTitle]);

  // Reconnect live radio as soon as the phone is back online.
  const wasOffline = useRef(false);
  useEffect(
    () =>
      NetInfo.addEventListener((s) => {
        if (s.isConnected && wasOffline.current) reconnectNow();
        wasOffline.current = s.isConnected === false;
      }),
    [],
  );

  // Push: register with the CMS (language + followed shows), and open the right tab on tap.
  useEffect(() => {
    if (!ready) return;
    syncPushRegistration({
      endpoint: config.devicesEndpoint, enabled: settings.notifyShows || settings.notifyNews,
      lang, follows: settings.notifyShows ? settings.follows : [], news: settings.notifyNews,
    });
  }, [ready, config.devicesEndpoint, settings.notifyShows, settings.notifyNews, lang, settings.follows]);

  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (lastResponse) openNotificationLink(lastResponse.notification.request.content.data);
  }, [lastResponse]);

  return null;
}
