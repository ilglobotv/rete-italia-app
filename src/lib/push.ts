/**
 * Push notifications through Expo's push service (which uses APNs on iOS and FCM on Android).
 * The CMS stores each device's Expo push token with its language and followed shows,
 * then sends "show starting", "new episode" and station alerts.
 */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { Linking, Platform } from 'react-native';
import { postJson } from './content';
import { load, save } from './storage';
import type { Lang } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const ROUTES: Record<string, Href> = {
  live: '/', podcasts: '/podcasts', timetable: '/timetable', community: '/community',
};

/** Opens the screen named in the notification's data.link ("live" | "podcasts" | "timetable" | "community" | https URL). */
export function openNotificationLink(data: unknown) {
  const link = (data as { link?: unknown } | null)?.link;
  if (typeof link !== 'string') return;
  if (ROUTES[link]) router.navigate(ROUTES[link]);
  else if (/^https:\/\//i.test(link)) Linking.openURL(link).catch(() => {});
}

async function getToken() {
  if (!Device.isDevice) return null; // simulators can't receive push
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Rete Italia', importance: AndroidImportance.DEFAULT, lightColor: '#00a651',
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('Push: no EAS projectId yet. Run `eas init` once to create it.');
    return null;
  }
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

/**
 * Register (or update) this device with the CMS. Sends nothing when notifications are off,
 * and unregisters the token instead.
 */
export async function syncPushRegistration(opts: { endpoint?: string; enabled: boolean; lang: Lang; follows: string[]; news: boolean }) {
  if (!opts.endpoint) return;
  try {
    const previous = await load<string | null>('pushToken', null);
    if (!opts.enabled) {
      if (previous) await postJson(opts.endpoint, { token: previous, remove: true });
      save('pushToken', null);
      return;
    }
    const token = await getToken();
    if (!token) return;
    await postJson(opts.endpoint, {
      token, platform: Platform.OS === 'ios' ? 'ios' : 'android', lang: opts.lang,
      follows: opts.follows, news: opts.news,
    });
    save('pushToken', token);
  } catch (e) {
    console.warn('Push registration failed', e);
  }
}
