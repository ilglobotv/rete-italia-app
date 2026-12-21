/**
 * Audio engine: live radio and podcast episodes through react-native-nitro-player.
 * One player drives the app, the lock screen / notification controls, Android Auto and CarPlay.
 * Everything here is module-level so it also works when a car starts the app without its phone screen.
 */
import { Image } from 'react-native';
import { PlayerQueue, TrackPlayer, type TrackItem } from 'react-native-nitro-player';
import { load, save } from './storage';
import type { CatchupItem, Episode, Podcast } from './types';

export const LIVE_TRACK_ID = 'live';
const LIVE_PLAYLIST_NAME = 'Rete Italia Live';
const RETRY_SECONDS = [2, 4, 8, 16, 30, 30];

export const artworkUri: string = Image.resolveAssetSource(require('../../assets/icon.png'))?.uri ?? '';

let configured: Promise<void> | null = null;
export function setupPlayer() {
  configured ??= TrackPlayer.configure({
    androidAutoEnabled: true,
    carPlayEnabled: true,
    showInNotification: true,
    remoteSkipBackwardInterval: 15,
    remoteSkipForwardInterval: 30,
    androidAudioFocus: 'pause',
  }).then(() => {
    TrackPlayer.onPlaybackStateChange((state, reason) => {
      if (state === 'playing') retryIndex = 0;
      if (reason === 'error' && isLive()) scheduleReconnect();
    });
    TrackPlayer.onChangeTrack((track) => {
      currentTrackId = track?.id ?? null;
    });
    TrackPlayer.onPlaybackProgressChange((position, duration) => {
      if (currentTrackId && currentTrackId !== LIVE_TRACK_ID && duration > 0) rememberPosition(currentTrackId, position, duration);
    });
  });
  return configured;
}

let currentTrackId: string | null = null;
export const isLive = () => currentTrackId === LIVE_TRACK_ID;

/** Reuse a playlist by name across launches (playlists persist natively), replacing its tracks. */
async function playlistWith(name: string, tracks: TrackItem[], description?: string, artwork?: string) {
  const existing = PlayerQueue.getAllPlaylists().find((p) => p.name === name);
  if (existing) {
    const same = existing.tracks.length === tracks.length && existing.tracks.every((t, i) => t.id === tracks[i].id && t.url === tracks[i].url);
    if (same) {
      await TrackPlayer.updateTracks(tracks);
      return existing.id;
    }
    if (existing.tracks.length) await PlayerQueue.removeTracksFromPlaylist(existing.id, existing.tracks.map((t) => t.id));
    await PlayerQueue.addTracksToPlaylist(existing.id, tracks);
    return existing.id;
  }
  const id = await PlayerQueue.createPlaylist(name, description, artwork);
  await PlayerQueue.addTracksToPlaylist(id, tracks);
  return id;
}

/* ---------------- Live ---------------- */

let liveUrl = '';
let mainUrl = '';
let backupUrl = '';
let livePlaylistId: string | null = null;
let liveMeta = { title: 'Rete Italia', artist: 'Live radio', art: '' };

const liveTrack = (): TrackItem => ({
  id: LIVE_TRACK_ID, url: liveUrl, title: liveMeta.title, artist: liveMeta.artist, album: 'Rete Italia', duration: 0, artwork: liveMeta.art || artworkUri,
});

/** Called whenever the CMS config arrives, so the car screens have the live stream ready before anyone opens the app. */
export async function prepareLive(url: string, backup = '') {
  await setupPlayer();
  mainUrl = url;
  backupUrl = backup && backup !== url ? backup : '';
  liveUrl = url;
  livePlaylistId = await playlistWith(LIVE_PLAYLIST_NAME, [liveTrack()], 'Live radio', artworkUri);
  return livePlaylistId;
}
export const getLivePlaylistId = () => livePlaylistId;

/** Always reloads, so listeners hear "now" rather than stale buffered audio. */
export async function playLive() {
  if (!livePlaylistId) return;
  if (!retryTimer && retryIndex === 0 && liveUrl !== mainUrl && mainUrl) {
    liveUrl = mainUrl;
    livePlaylistId = await playlistWith(LIVE_PLAYLIST_NAME, [liveTrack()], 'Live radio', artworkUri);
  }
  cancelReconnect();
  await PlayerQueue.loadPlaylist(livePlaylistId, 0);
  currentTrackId = LIVE_TRACK_ID;
  await TrackPlayer.play();
}

/** Show and song on the lock screen, notification, Android Auto and CarPlay. */
export async function setLiveMetadata(title: string, artist: string, art = '') {
  if (title === liveMeta.title && artist === liveMeta.artist && art === liveMeta.art) return;
  liveMeta = { title, artist, art };
  if (liveUrl) await TrackPlayer.updateTracks([liveTrack()]).catch(() => {});
}

let retryIndex = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
export let onReconnecting: (waiting: boolean) => void = () => {};
export const setReconnectListener = (fn: (waiting: boolean) => void) => (onReconnecting = fn);

function scheduleReconnect() {
  if (retryTimer || retryIndex >= RETRY_SECONDS.length) {
    if (retryIndex >= RETRY_SECONDS.length) onReconnecting(false);
    return;
  }
  onReconnecting(true);
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    retryIndex++;
    // Alternate between the main stream and the backup, so one source being down doesn't stop the radio.
    if (backupUrl) {
      liveUrl = retryIndex % 2 === 1 ? backupUrl : mainUrl;
      livePlaylistId = await playlistWith(LIVE_PLAYLIST_NAME, [liveTrack()], 'Live radio', artworkUri).catch(() => livePlaylistId);
    }
    playLive().catch(scheduleReconnect);
  }, RETRY_SECONDS[retryIndex] * 1000);
}
function cancelReconnect() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  onReconnecting(false);
}
/** Call when the phone comes back online while live was playing. */
export function reconnectNow() {
  if (isLive()) {
    retryIndex = 0;
    playLive().catch(() => {});
  }
}

/* ---------------- Podcasts ---------------- */

const podcastPlaylists = new Map<string, string>();

const episodeTrack = (p: Podcast, e: Episode): TrackItem => ({
  id: `ep:${e.id}`, url: e.audioUrl, title: e.title, artist: p.title, album: p.author ?? 'Rete Italia',
  duration: e.duration ?? 0, artwork: e.image || p.image || artworkUri,
});

/** Audio episodes of each show become a playlist, which Android Auto and CarPlay list too. */
export async function preparePodcasts(podcasts: Podcast[]) {
  await setupPlayer();
  for (const p of podcasts) {
    const tracks = p.episodes.filter((e) => e.type === 'audio' && e.audioUrl).map((e) => episodeTrack(p, e));
    if (tracks.length) podcastPlaylists.set(p.id, await playlistWith(`podcast:${p.id}`, tracks, p.title, p.image));
  }
  return podcastPlaylists;
}
export const getPodcastPlaylistId = (podcastId: string) => podcastPlaylists.get(podcastId);

export async function playEpisode(p: Podcast, e: Episode) {
  cancelReconnect();
  const playlistId = podcastPlaylists.get(p.id) ?? (await preparePodcasts([p])).get(p.id);
  if (!playlistId) return;
  const audio = p.episodes.filter((x) => x.type === 'audio' && x.audioUrl);
  const index = Math.max(0, audio.findIndex((x) => x.id === e.id));
  await PlayerQueue.loadPlaylist(playlistId, index);
  currentTrackId = `ep:${e.id}`;
  const saved = (await positions())[`ep:${e.id}`];
  if (saved && !saved.done && saved.position > 5) await TrackPlayer.seek(saved.position);
  await TrackPlayer.play();
}

/* ---------------- Catch-up ---------------- */

/** Audio replay of a finished show (HLS VOD from the stream recordings). Resumes like a podcast. */
export async function playCatchup(item: CatchupItem, title: string, subtitle: string) {
  const url = item.audio || item.video;
  if (!url) return;
  cancelReconnect();
  await setupPlayer();
  const id = `cu:${item.date}:${item.from}`;
  const playlistId = await playlistWith('catchup', [
    { id, url, title, artist: subtitle, album: 'Rete Italia', duration: 0, artwork: item.image || artworkUri },
  ], 'Catch-up');
  await PlayerQueue.loadPlaylist(playlistId, 0);
  currentTrackId = id;
  const saved = (await positions())[id];
  if (saved && !saved.done && saved.position > 5) await TrackPlayer.seek(saved.position);
  await TrackPlayer.play();
}

/** All audio replays as one playlist (newest first), for the Catch-up screens in Android Auto and CarPlay. */
let catchupWeekId: string | null = null;
export async function prepareCatchupWeek(items: CatchupItem[], label: (x: CatchupItem) => { title: string; subtitle: string }) {
  await setupPlayer();
  const tracks: TrackItem[] = [...items]
    .filter((x) => x.audio || x.video)
    .sort((a, b) => `${b.date}${b.from}`.localeCompare(`${a.date}${a.from}`))
    .map((x) => {
      const { title, subtitle } = label(x);
      return { id: `cu:${x.date}:${x.from}`, url: (x.audio || x.video)!, title, artist: subtitle, album: 'Rete Italia', duration: 0, artwork: x.image || artworkUri };
    });
  catchupWeekId = tracks.length ? await playlistWith('catchup-week', tracks, 'Catch-up') : null;
  return catchupWeekId;
}
export const getCatchupWeekId = () => catchupWeekId;

/* ---------------- Resume positions ---------------- */

type Positions = Record<string, { position: number; duration: number; done?: boolean }>;
let positionCache: Positions | null = null;
let lastSave = 0;
export async function positions() {
  positionCache ??= await load<Positions>('positions', {});
  return positionCache;
}
function rememberPosition(trackId: string, position: number, duration: number) {
  if (!positionCache) return void positions();
  positionCache[trackId] = { position, duration, done: duration - position < 30 };
  if (Date.now() - lastSave > 10000) {
    lastSave = Date.now();
    save('positions', positionCache);
  }
}

/* ---------------- Sleep timer ---------------- */

let sleepTimer: ReturnType<typeof setTimeout> | null = null;
export let sleepEndsAt: number | null = null;

export function setSleepTimer(minutes: number | null, onDone?: () => void) {
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  sleepEndsAt = null;
  if (!minutes) return;
  sleepEndsAt = Date.now() + minutes * 60000;
  sleepTimer = setTimeout(async () => {
    // Fade out over 8 seconds, then pause and restore the volume.
    for (let v = 100; v >= 0; v -= 10) {
      await TrackPlayer.setVolume(v).catch(() => {});
      await new Promise((r) => setTimeout(r, 800));
    }
    await TrackPlayer.pause();
    await TrackPlayer.setVolume(100);
    sleepTimer = null;
    sleepEndsAt = null;
    onDone?.();
  }, minutes * 60000);
}
