import type { AppConfig } from './types';

/**
 * Base address of the app backend, which is the Rete Italia website's API:
 * https://reteitalia.com.au/api/app (backend/routes/app_feed.py in ilglobotv/reteitalia20260109).
 * Set EXPO_PUBLIC_CMS_URL in .env (see .env.example).
 * Empty = demo mode: the app runs on the built-in sample content and the real streams below.
 */
export const CMS_URL = (process.env.EXPO_PUBLIC_CMS_URL ?? '').replace(/\/+$/, '');

export const feedUrl = (name: 'config' | 'schedule' | 'notices' | 'podcasts' | 'nowplaying') =>
  CMS_URL ? `${CMS_URL}/feed/${name}.json` : '';

/** Used until the CMS answers, and whenever it can't be reached. */
export const DEFAULT_CONFIG: AppConfig = {
  // HTTPS audio-only (AAC 128k) rendition of the same broadcast as the video.
  liveAudioUrl: 'https://d3k8wzt41aflvx.cloudfront.net/RETEITALIATV/Live_aac128.m3u8',
  // moderntv channel42. Its server limits viewers by IP/country.
  liveVideoUrl: 'https://globo.moderntv.eu/vlc/ip-channel/channel42.m3u8',
  timeZone: 'Australia/Melbourne',
  defaultLanguage: 'en',
  studio: {},
  ads: { networkCode: '', units: { leaderboard: 'reteitalia/leaderboard', mrec: 'reteitalia/mrec', tower: 'reteitalia/tower' }, minRefreshSeconds: 30 },
  banner: null,
  reviews: [],
  // Replays of finished shows (7 days), written by the catch-up job next to the recordings.
  catchupIndexUrl: 'https://d3k8wzt41aflvx.cloudfront.net/RETEITALIATV/catchup/index.json',
  feedbackEndpoint: CMS_URL ? `${CMS_URL}/feedback` : '',
  devicesEndpoint: CMS_URL ? `${CMS_URL}/devices` : '',
};

export const NOW_PLAYING_SECONDS = 20;
export const BRAND = { green: '#00a651', greenDark: '#00853f', red: '#ed1c24', grey: '#d1d3d4' };
